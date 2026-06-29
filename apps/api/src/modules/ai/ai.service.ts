import { HttpService } from '@nestjs/axios';
import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { firstValueFrom } from 'rxjs';

import { AuditService } from '../../common/audit/audit.service';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service';
import { ALL_MODULE_KEYS } from '../module-access/module-catalogue';
import { isAuditedActionModule } from './ask-sensitivity.registry';
import type { CorrectionResponseDto } from './dto/correction.dto';
import type { ResolveResponseDto } from './dto/resolve.dto';
import { computeCorrections } from './text-diff';

// Unleash kill-switch (AgDR-0148). Defaults OFF per AgDR-0206 §5: the feature
// "stays off until CPU latency on the shared VPS is acceptable", so a flag-absent
// / Unleash-down state must NOT enable correction. Flip `ai-text-correction` on
// in Unleash once validated.
const AI_CORRECTION_FLAG = 'ai-text-correction';
// Unleash kill-switch for the Cmd+K `ask` natural-language resolver (AgDR-0217).
const AI_ASK_FLAG = 'ai-ask';

// Self-hosted EU LLM is the ONLY corrector (AgDR-0206 + AgDR-0218/0219): zero
// data egress, French-native Mistral served by Ollama behind LiteLLM. With no
// LiteLLM gateway configured, text correction is simply unavailable.
// cspell:disable
const CORRECTION_SYSTEM_PROMPT =
  'Tu es un correcteur orthographique et grammatical francais. Tu renvoies le ' +
  "texte de l'utilisateur en corrigeant UNIQUEMENT les fautes (orthographe, " +
  "grammaire, accord, conjugaison, ponctuation). Tu n'ajoutes JAMAIS de contenu " +
  'nouveau : pas de tableau, pas de liste, pas de phrase ajoutee, pas de ' +
  'repetition. Tu ne reponds pas au contenu. Tu renvoies le seul texte corrige, ' +
  'sans guillemets ni commentaire.';

// Few-shot steers the small self-hosted model away from over-generating: a 7B
// tends to "continue" the text (e.g. invent a table when one is mentioned).
// Each pair shows an erroneous input mapped to a correct-ONLY output.
const CORRECTION_FEWSHOT: readonly {
  role: 'user' | 'assistant';
  content: string;
}[] = [
  { role: 'user', content: 'jai un tableaux avec des donné manquant' },
  {
    role: 'assistant',
    content: "J'ai un tableau avec des données manquantes.",
  },
  { role: 'user', content: 'les chercheur on analyser les echantillon' },
  {
    role: 'assistant',
    content: 'Les chercheurs ont analysé les échantillons.',
  },
];

// English correction prompt + few-shot. AgDR-0206's per-field config carries a
// BCP-47 `language`; OLS is an fr/en product (AgDR-LOCAL-0015), so an English
// request must be corrected by an English corrector — not the French one.
const CORRECTION_SYSTEM_PROMPT_EN =
  'You are an English spelling and grammar corrector. You return the user text ' +
  'fixing ONLY the mistakes (spelling, grammar, agreement, conjugation, ' +
  'punctuation). You NEVER add new content: no table, no list, no added ' +
  'sentence, no repetition. You do not answer the content. You return only the ' +
  'corrected text, without quotes or comment.';

const CORRECTION_FEWSHOT_EN: readonly {
  role: 'user' | 'assistant';
  content: string;
}[] = [
  { role: 'user', content: 'i has a table with missing datas' },
  {
    role: 'assistant',
    content: 'I have a table with missing data.',
  },
  { role: 'user', content: 'the researcher have analysed the sample' },
  {
    role: 'assistant',
    content: 'The researchers have analysed the samples.',
  },
];
// cspell:enable

interface ChatCompletion {
  choices: { message: { content: string } }[];
}

// AgDR-LOCAL-0029 §5 — server-authoritative EU model-provenance allowlist. Every
// customer-facing LLM call (text correction + `ask`) MUST resolve its model id
// through this set of EU-sovereign ids (currently the self-hosted Mistral served
// by Ollama, AgDR-0218/0219). A configured id NOT on the allowlist is REFUSED
// before any provider call (fail closed) so a one-line AI_CORRECTION_MODEL change
// can never silently egress regulated EU customer text to a non-EU model. The
// dev-tooling cloud ids in AgDR-0174's shared LiteLLM model_list are by
// construction unreachable from this customer-facing path; a future intentional
// cloud customer-facing feature must amend AgDR-LOCAL-0029 and this set
// explicitly — the change is then visible, not a silent config edit.
const EU_MODEL_ALLOWLIST: ReadonlySet<string> = new Set(['mistral-self-host']);

// AgDR-0217 — `ask` resolution. The model maps NL → ONE declared command id, or
// answers / clarifies. It is a translator: the server re-enforces that any
// returned id was actually offered (parseResolution), never trusting the model
// as the authority. cspell:disable
const ASK_SYSTEM_PROMPT =
  "Tu es un routeur d'intention pour une palette de commandes scientifique. On te " +
  'donne une liste d\'actions disponibles ("id: titre") puis une requête. Réponds ' +
  "en JSON STRICT, rien d'autre. Si une action correspond à l'intention : " +
  '{"kind":"command","commandId":"<un id EXACT de la liste>"}. Si l\'utilisateur ' +
  "veut consulter la fiche d'une entité (ex. « fiche de E. coli ») : " +
  '{"kind":"search","terms":["<nom de l\'entité>"]}. S\'il veut COMPARER deux ' +
  'entités ou plus (ex. « compare staph aureus et epidermidis ») : ' +
  '{"kind":"compare","terms":["<entité 1>","<entité 2>"]}. Pour une question ' +
  'générale à laquelle répondre brièvement : {"kind":"answer","answer":"..."}. ' +
  "Si l'intention est ambiguë ou qu'aucune action ne convient : " +
  '{"kind":"clarify","clarification":"..."}. Dans `terms` tu mets UNIQUEMENT les ' +
  "noms/identifiants des entités demandées — JAMAIS le contenu d'une fiche, tu ne " +
  "connais pas les données du catalogue, c'est l'application qui les récupère. " +
  "N'invente JAMAIS un id d'action absent de la liste.";
const ASK_MSG_UNAVAILABLE = 'Résolution IA indisponible — utilisez les préfixes >, @ ou #.';
const ASK_MSG_UNPARSEABLE = 'Intention non comprise — reformulez ou utilisez >, @, #.';
const ASK_MSG_NO_MATCH = 'Aucune action correspondante trouvée.';
const ASK_MSG_DEFAULT = 'Pouvez-vous préciser votre demande ?';
// cspell:enable

@Injectable()
export class AiService {
  constructor(
    @InjectPinoLogger(AiService.name)
    private readonly logger: PinoLogger,
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly featureFlags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  // AgDR-LOCAL-0029 §5 — resolve the customer-facing model id and enforce the
  // EU-only inference boundary architecturally. Reads AI_CORRECTION_MODEL (the
  // single selector both customer-facing paths share) and REFUSES any id not on
  // the server-authoritative EU allowlist with ServiceUnavailable, BEFORE any
  // provider call — so a misconfigured selector fails closed instead of
  // transferring EU customer data to a non-EU provider (GDPR Chapter V). The
  // boundary is thus code-enforced, not a default-string convention.
  private resolveEuModelId(): string {
    const model = this.config.get<string>('AI_CORRECTION_MODEL') ?? 'mistral-self-host';
    if (!EU_MODEL_ALLOWLIST.has(model)) {
      this.logger.error(
        `Refusing off-allowlist model '${model}' on the customer-facing path: not an EU-sovereign id (AgDR-LOCAL-0029). Failing closed to protect the EU-only inference boundary.`,
      );
      throw new ServiceUnavailableException('AI inference is restricted to EU-sovereign models');
    }
    return model;
  }

  // AgDR-LOCAL-0043 (#486) — journal an in-product AI action into the immutable
  // AgDR-0136 log with `actorType: 'AI'` + model provenance (AgDR-0165), scoped to
  // the owning lab so it surfaces in the org's inspection review (AgDR-LOCAL-0040).
  // NO raw prompt / user content is stored — metadata only (AgDR-0174 redaction).
  // This is the provenance trail; the mandatory human sign-off (decision-point 4)
  // lands with the AgDR-LOCAL-0039 e-signature mechanism. The `actorType` enum
  // widening to { HUMAN, AI, SYSTEM } is deferred (it rewrites hashed rows → needs
  // a build-phase DB reset); 'AI' is an additive value in the existing column.
  private async journalAiAction(
    action: string,
    organizationId: bigint | null,
    payload: Record<string, unknown>,
  ): Promise<void> {
    await this.audit.record({
      actorId: null,
      actorType: 'AI',
      action,
      targetType: 'ai-proposal',
      targetId: null,
      payload,
      organizationId,
    });
  }

  async correctText(
    text: string,
    language = 'fr',
    organizationId: bigint | null = null,
  ): Promise<CorrectionResponseDto> {
    if (!this.featureFlags.bool(AI_CORRECTION_FLAG, false)) {
      // #736 — a disabled feature is not a DB outage: carry the explicit
      // `feature.disabled` code so the Problem Details `code` is correct instead of
      // the misleading `infra.database_unavailable` 503 status fallback.
      throw new ServiceUnavailableException({
        message: 'AI text correction is currently disabled',
        code: 'feature.disabled',
      });
    }

    // The self-hosted EU LLM (AgDR-0206) is the ONLY correction path: zero data
    // egress, no external rule-based fallback. With no LiteLLM gateway wired in,
    // correction is unavailable rather than egressing user text off-platform.
    const litellmBaseUrl = this.config.get<string>('LITELLM_BASE_URL');
    if (!litellmBaseUrl) {
      throw new ServiceUnavailableException(
        'AI text correction is not configured (no self-hosted LLM gateway)',
      );
    }
    return this.correctViaLlm(text, litellmBaseUrl, language, organizationId);
  }

  // ── AgDR-0217: Cmd+K `ask` resolution ──
  // Maps a natural-language query onto ONE of the user's authorized commands
  // (the frontend sends only authorized items; the backend re-enforces that any
  // resolved id was actually offered). The model never executes — it resolves;
  // the frontend runs the command through the existing (authz-checked) code.
  async resolve(
    query: string,
    items: readonly { id: string; title: string; description?: string }[],
    language = 'fr',
    organizationId: bigint | null = null,
  ): Promise<ResolveResponseDto> {
    if (!this.featureFlags.bool(AI_ASK_FLAG, true)) {
      // #736 — same feature-disabled labelling fix as correctText.
      throw new ServiceUnavailableException({
        message: 'AI ask resolution is currently disabled',
        code: 'feature.disabled',
      });
    }

    const baseUrl = this.config.get<string>('LITELLM_BASE_URL');
    if (!baseUrl) {
      // No self-hosted LLM wired → cannot resolve; steer to the deterministic prefixes.
      return { kind: 'clarify', clarification: ASK_MSG_UNAVAILABLE };
    }

    // AgDR-LOCAL-0029 — egress-context filter. Only PUBLIC module-catalogue
    // metadata may form the LLM resolution context: drop any item whose id is not
    // a recognized public module key, so cross-user / proprietary-curated /
    // entity-shaped context can never be forwarded across the LiteLLM boundary
    // (AgDR-0174). This is server-authoritative — the client `items` are NOT
    // trusted. The bounded list is also what `parseResolution` re-enforces
    // against, so a dropped item is neither sent to the provider nor resolvable.
    const allowed = items.filter((i) => ALL_MODULE_KEYS.has(i.id));
    if (allowed.length === 0) {
      return { kind: 'clarify', clarification: ASK_MSG_NO_MATCH };
    }

    const model = this.resolveEuModelId();
    const apiKey = this.config.get<string>('LITELLM_API_KEY') ?? '';
    const catalogue = allowed
      .map((i) => {
        const desc = i.description ? ` — ${i.description}` : '';
        return `- ${i.id}: ${i.title}${desc}`;
      })
      .join('\n');

    let raw: string;
    try {
      const response = await firstValueFrom(
        this.http.post<ChatCompletion>(
          `${baseUrl}/chat/completions`,
          {
            model,
            temperature: 0,
            max_tokens: 200,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: ASK_SYSTEM_PROMPT },
              {
                role: 'user',
                content: `Actions disponibles:\n${catalogue}\n\nRequête (${language}): ${query}`,
              },
            ],
          },
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      raw = response.data.choices[0]?.message?.content ?? '';
    } catch (err) {
      this.logger.error('Self-hosted LLM resolve failed', err);
      throw new InternalServerErrorException('Resolution failed');
    }

    const resolved = this.parseResolution(raw, allowed);
    await this.recordCommandResolution(resolved, model, organizationId);
    return resolved;
  }

  /**
   * Side-effects of a resolution: a debug note when `ask` resolves to an audited
   * module (AgDR-LOCAL-0029 — navigation-only; the audited action still needs its
   * own human-initiated, authz-guarded control), and the AgDR-LOCAL-0043 journal
   * of the AI-PROPOSED command. An answer/clarification is Q&A, not a proposed
   * action on a record, so it is not journaled.
   */
  private async recordCommandResolution(
    resolved: ResolveResponseDto,
    model: string,
    organizationId: bigint | null,
  ): Promise<void> {
    if (resolved.kind !== 'command' || !resolved.commandId) return;
    if (isAuditedActionModule(resolved.commandId)) {
      this.logger.debug(
        `ask resolved to audited module '${resolved.commandId}' (navigation-only; action requires human confirm)`,
      );
    }
    await this.journalAiAction('ai.ask.proposed', organizationId, {
      modelId: model,
      surface: 'ask',
      aiGenerated: true,
      commandId: resolved.commandId,
      auditedModule: isAuditedActionModule(resolved.commandId),
    });
  }

  /** Parse + RE-ENFORCE the model's resolution (AgDR-0217: the app is the authority). */
  private parseResolution(raw: string, items: readonly { id: string }[]): ResolveResponseDto {
    let parsed: {
      kind?: string;
      commandId?: string;
      answer?: string;
      clarification?: string;
      terms?: unknown[];
    };
    try {
      parsed = JSON.parse(this.sanitize(raw)) as typeof parsed;
    } catch {
      return { kind: 'clarify', clarification: ASK_MSG_UNPARSEABLE };
    }

    if (parsed.kind === 'command') {
      // The model never decides authority: the id MUST be one we offered.
      const allowed =
        typeof parsed.commandId === 'string' && items.some((i) => i.id === parsed.commandId);
      return allowed
        ? { kind: 'command', commandId: parsed.commandId }
        : { kind: 'clarify', clarification: ASK_MSG_NO_MATCH };
    }
    if (parsed.kind === 'answer' && parsed.answer) {
      return { kind: 'answer', answer: parsed.answer };
    }
    // AgDR-LOCAL-0045 — search/compare resolve to entity names/IDs only. The model
    // emits the `terms`; the application fetches the records via the existing
    // authorized data path and drives the detail panel (fiche) / comparison UI
    // client-side, so catalogue content never enters the prompt (LOCAL-0029 §3).
    if (parsed.kind === 'search' || parsed.kind === 'compare') {
      return this.parseSearchCompare(parsed.kind, parsed.terms);
    }
    return {
      kind: 'clarify',
      clarification: parsed.clarification ?? ASK_MSG_DEFAULT,
    };
  }

  /** A compare needs ≥2 entities; a search needs ≥1. Filters to non-empty strings. */
  private parseSearchCompare(
    kind: 'search' | 'compare',
    rawTerms: unknown[] | undefined,
  ): ResolveResponseDto {
    const terms = Array.isArray(rawTerms)
      ? rawTerms.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [];
    const minTerms = kind === 'compare' ? 2 : 1;
    return terms.length >= minTerms
      ? { kind, terms }
      : { kind: 'clarify', clarification: ASK_MSG_DEFAULT };
  }

  private async correctViaLlm(
    text: string,
    baseUrl: string,
    language = 'fr',
    organizationId: bigint | null = null,
  ): Promise<CorrectionResponseDto> {
    const model = this.resolveEuModelId();
    const apiKey = this.config.get<string>('LITELLM_API_KEY') ?? '';

    // BCP-47 `language` (AgDR-0206 per-field config): English requests get the
    // English corrector, everything else falls back to the French default.
    const isEnglish = language.toLowerCase().startsWith('en');
    const systemPrompt = isEnglish ? CORRECTION_SYSTEM_PROMPT_EN : CORRECTION_SYSTEM_PROMPT;
    const fewShot = isEnglish ? CORRECTION_FEWSHOT_EN : CORRECTION_FEWSHOT;

    let correctedText: string;
    try {
      const response = await firstValueFrom(
        this.http.post<ChatCompletion>(
          `${baseUrl}/chat/completions`,
          {
            model,
            temperature: 0,
            // Bound output to roughly the input size (+margin): a correction is
            // never much longer than its input, so this caps run-away generation.
            max_tokens: Math.min(2048, Math.ceil(text.length / 2) + 80),
            messages: [
              { role: 'system', content: systemPrompt },
              ...fewShot,
              { role: 'user', content: text },
            ],
          },
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      correctedText = this.sanitize(response.data.choices[0]?.message?.content ?? '');
    } catch (err) {
      this.logger.error('Self-hosted LLM correction failed', err);
      throw new InternalServerErrorException('Text correction failed');
    }

    // Guard against small-model over-generation (hallucinated tables, duplicated
    // sentences): a correction is never much longer than its input, so an
    // implausibly long output means the model "continued" instead of correcting.
    // Treat empty OR over-long output as a no-op rather than apply corrupted
    // text. Quality trip-wire → escalate to a larger model (AgDR-0218) to reduce
    // these no-ops.
    const overLong = correctedText.length > text.length * 1.5 + 40;
    if (!correctedText || overLong) {
      if (overLong) {
        this.logger.warn(
          `Self-hosted correction rejected: output ${correctedText.length} vs input ${text.length} chars (likely over-generation)`,
        );
      }
      return { correctedText: text, corrections: [], correctionCount: 0 };
    }

    const corrections = computeCorrections(text, correctedText);
    // AgDR-LOCAL-0043 — journal only an ACTUAL proposal (≥1 correction); a no-op
    // (handled above) proposed no change to a record.
    if (corrections.length > 0) {
      await this.journalAiAction('ai.correction.proposed', organizationId, {
        modelId: model,
        surface: 'correction',
        aiGenerated: true,
        correctionCount: corrections.length,
      });
    }
    return { correctedText, corrections, correctionCount: corrections.length };
  }

  /** Strip wrapping code fences / quotes a small model sometimes adds. */
  private sanitize(raw: string): string {
    let out = raw.trim();
    if (out.startsWith('```')) {
      out = out
        .replace(/^```[a-z]*\n?/i, '')
        .replace(/\n?```$/i, '')
        .trim();
    }
    const pairs: readonly (readonly [string, string])[] = [
      ['"', '"'],
      ['«', '»'],
      ['“', '”'],
      ["'", "'"],
    ];
    for (const [open, close] of pairs) {
      if (out.length >= 2 && out.startsWith(open) && out.endsWith(close)) {
        return out.slice(open.length, out.length - close.length).trim();
      }
    }
    return out;
  }
}
