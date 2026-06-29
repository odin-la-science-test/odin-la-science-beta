// cspell:disable
/* eslint-disable sonarjs/no-clear-text-protocols -- internal app_net service URL in a test mock, never a TLS endpoint */
import { HttpService } from '@nestjs/axios';
import { InternalServerErrorException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { getLoggerToken } from 'nestjs-pino';
import { of, throwError } from 'rxjs';

import { AuditService } from '../../common/audit/audit.service';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service';
import { ALL_MODULE_KEYS } from '../module-access/module-catalogue';
import { AiService } from './ai.service';
import { AUDITED_ACTION_MODULE_KEYS, isAuditedActionModule } from './ask-sensitivity.registry';

const LLM_CONFIG: Record<string, string | undefined> = {
  LITELLM_BASE_URL: 'http://litellm:4000/v1',
  LITELLM_API_KEY: 'sk-test',
  AI_CORRECTION_MODEL: 'mistral-self-host',
};

const chat = (content: string) => of({ data: { choices: [{ message: { content } }] } });

describe('AiService', () => {
  let service: AiService;
  const http = { post: jest.fn() };
  const featureFlags = { bool: jest.fn() };
  const config = { get: jest.fn() };
  const logger = { error: jest.fn(), warn: jest.fn(), debug: jest.fn() };
  const audit = { record: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    config.get.mockImplementation((key: string) => LLM_CONFIG[key]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: HttpService, useValue: http },
        { provide: ConfigService, useValue: config },
        { provide: FeatureFlagsService, useValue: featureFlags },
        { provide: getLoggerToken(AiService.name), useValue: logger },
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = module.get(AiService);
  });

  describe('kill-switch (ai-text-correction flag)', () => {
    it('throws ServiceUnavailable and never calls a provider when the flag is off', async () => {
      featureFlags.bool.mockReturnValue(false);

      await expect(service.correctText('helo')).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(featureFlags.bool).toHaveBeenCalledWith('ai-text-correction', false);
      expect(http.post).not.toHaveBeenCalled();
    });

    // #736 — a disabled feature must surface the `feature.disabled` code so the
    // GlobalExceptionFilter does NOT relabel the 503 as `infra.database_unavailable`.
    it('tags the disabled-feature 503 with the feature.disabled code (#736)', async () => {
      featureFlags.bool.mockReturnValue(false);

      await expect(service.correctText('helo')).rejects.toMatchObject({
        response: { code: 'feature.disabled' },
      });
    });
  });

  describe('self-hosted LLM (default path)', () => {
    beforeEach(() => featureFlags.bool.mockReturnValue(true));

    it('routes to LiteLLM and reconstructs corrections from the diff', async () => {
      const original = 'Les chercheur on analyser les echantillon.';
      const corrected = 'Les chercheurs ont analysé les échantillons.';
      http.post.mockReturnValue(chat(corrected));

      const result = await service.correctText(original);

      expect(http.post).toHaveBeenCalledTimes(1);
      const [url, body] = http.post.mock.calls[0] as [string, { model: string }];
      expect(url).toBe('http://litellm:4000/v1/chat/completions');
      expect(body.model).toBe('mistral-self-host');

      expect(result.correctedText).toBe(corrected);
      expect(result.correctionCount).toBeGreaterThan(0);
      for (const c of result.corrections) {
        expect(c.original).toBe(original.slice(c.offset, c.offset + c.length));
      }
    });

    it('strips wrapping quotes the model may add', async () => {
      http.post.mockReturnValue(chat('"Bonjour le monde."'));
      const result = await service.correctText('bonjour le monde.');
      expect(result.correctedText).toBe('Bonjour le monde.');
    });

    it('returns a no-op when the model output is empty', async () => {
      http.post.mockReturnValue(chat('   '));
      const result = await service.correctText('texte');
      expect(result.correctedText).toBe('texte');
      expect(result.correctionCount).toBe(0);
    });

    it('rejects (no-op) when the model over-generates (output >> input)', async () => {
      // 7B models sometimes "continue" the text (hallucinated table, duplication).
      http.post.mockReturnValue(chat('mot '.repeat(200)));
      const result = await service.correctText('un court texte a corriger');
      expect(result.correctedText).toBe('un court texte a corriger');
      expect(result.correctionCount).toBe(0);
    });

    it('throws InternalServerError when the LLM call fails', async () => {
      http.post.mockReturnValue(throwError(() => new Error('network down')));
      await expect(service.correctText('helo')).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  describe('no LiteLLM gateway configured', () => {
    beforeEach(() => {
      featureFlags.bool.mockReturnValue(true);
      config.get.mockImplementation((key: string) =>
        key === 'LITELLM_BASE_URL' ? undefined : LLM_CONFIG[key],
      );
    });

    it('throws ServiceUnavailable and never calls a provider (no rule-based fallback)', async () => {
      await expect(service.correctText('helo')).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(http.post).not.toHaveBeenCalled();
    });
  });

  // AgDR-LOCAL-0029 §5 — the architectural EU-only inference boundary. A model id
  // not on the server-authoritative EU allowlist (e.g. a dev-tooling cloud id
  // reached via a misconfigured AI_CORRECTION_MODEL) MUST be refused before any
  // provider call, on BOTH customer-facing paths — sovereignty fails closed,
  // regulated EU customer text never egresses to a non-EU model.
  describe('EU-only inference boundary (server-authoritative model allowlist)', () => {
    beforeEach(() => featureFlags.bool.mockReturnValue(true));

    const offAllowlist = (key: string): string | undefined =>
      key === 'AI_CORRECTION_MODEL' ? 'claude-opus-cloud' : LLM_CONFIG[key];

    it('correctText: refuses an off-allowlist model with ServiceUnavailable, never calling a provider', async () => {
      config.get.mockImplementation(offAllowlist);
      await expect(service.correctText('helo')).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(http.post).not.toHaveBeenCalled();
    });

    it('resolve: refuses an off-allowlist model with ServiceUnavailable, never calling a provider', async () => {
      config.get.mockImplementation(offAllowlist);
      await expect(
        service.resolve('q', [{ id: 'inventory', title: 'Inventaire' }]),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(http.post).not.toHaveBeenCalled();
    });

    it('allows the EU-sovereign default (mistral-self-host) through the guard', async () => {
      // LLM_CONFIG.AI_CORRECTION_MODEL === 'mistral-self-host' (on the allowlist).
      http.post.mockReturnValue(chat('Bonjour.'));
      await expect(service.correctText('bonjur')).resolves.toBeDefined();
      expect(http.post).toHaveBeenCalledTimes(1);
      const [, body] = http.post.mock.calls[0] as [string, { model: string }];
      expect(body.model).toBe('mistral-self-host');
    });
  });

  describe('ask resolution (resolve, AgDR-0217)', () => {
    // Real public module keys (must be in the AgDR-LOCAL-0029 egress allow-list,
    // i.e. the server-side module catalogue) — otherwise the egress filter drops
    // them. `inventory` is a public lab tool; `bacteriology` an Atlas module.
    const items = [
      { id: 'bacteriology', title: 'Bacteriologie' },
      { id: 'inventory', title: 'Inventaire' },
    ];
    beforeEach(() => featureFlags.bool.mockReturnValue(true));

    it('throws ServiceUnavailable when the ask flag is off', async () => {
      featureFlags.bool.mockReturnValue(false);
      await expect(service.resolve('q', items)).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(http.post).not.toHaveBeenCalled();
    });

    it('resolves to a command whose id was offered', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'command', commandId: 'inventory' })));
      const r = await service.resolve('montre mon stock', items);
      expect(r).toEqual({ kind: 'command', commandId: 'inventory' });
    });

    it('downgrades to clarify when the model returns an id never offered (re-enforce)', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'command', commandId: 'mod-hacker' })));
      const r = await service.resolve('q', items);
      expect(r.kind).toBe('clarify');
    });

    it('returns an answer when kind=answer', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'answer', answer: 'Voici.' })));
      const r = await service.resolve('q', items);
      expect(r).toEqual({ kind: 'answer', answer: 'Voici.' });
    });

    // AgDR-LOCAL-0045 — the resolver emits entity names/IDs only for a fiche
    // (search) / comparison (compare); the app fetches + renders client-side, so
    // no catalogue content ever crosses the LLM boundary.
    it('returns search terms for a fiche request (kind=search)', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'search', terms: ['E. coli'] })));
      const r = await service.resolve('fiche de E. coli', items);
      expect(r).toEqual({ kind: 'search', terms: ['E. coli'] });
    });

    it('returns >=2 compare terms for a comparison request (kind=compare)', async () => {
      http.post.mockReturnValue(
        chat(JSON.stringify({ kind: 'compare', terms: ['S. aureus', 'S. epidermidis'] })),
      );
      const r = await service.resolve('compare staph aureus et epidermidis', items);
      expect(r).toEqual({ kind: 'compare', terms: ['S. aureus', 'S. epidermidis'] });
    });

    it('downgrades compare to clarify when fewer than two terms are emitted', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'compare', terms: ['S. aureus'] })));
      const r = await service.resolve('compare', items);
      expect(r.kind).toBe('clarify');
    });

    it('downgrades search to clarify when no usable term is emitted', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'search', terms: ['  '] })));
      const r = await service.resolve('fiche', items);
      expect(r.kind).toBe('clarify');
    });

    it('clarifies on unparseable model output', async () => {
      http.post.mockReturnValue(chat('not json at all'));
      const r = await service.resolve('q', items);
      expect(r.kind).toBe('clarify');
    });

    it('clarifies (unavailable) when no LiteLLM is configured', async () => {
      config.get.mockImplementation((key: string) =>
        key === 'LITELLM_BASE_URL' ? undefined : LLM_CONFIG[key],
      );
      const r = await service.resolve('q', items);
      expect(r.kind).toBe('clarify');
      expect(http.post).not.toHaveBeenCalled();
    });

    // AgDR-LOCAL-0029 — confirm-gate + egress binding. `ask` is navigation-only;
    // these prove the two server-side invariants the AgDR lands.
    describe('AgDR-LOCAL-0029 — egress binding + audited-class gate', () => {
      beforeEach(() => featureFlags.bool.mockReturnValue(true));

      /** The catalogue string the resolver forwarded to the LLM provider. */
      const sentCatalogue = (): string => {
        const [, body] = http.post.mock.calls[0] as [
          string,
          { messages: { role: string; content: string }[] },
        ];
        return body.messages.map((m) => m.content).join('\n');
      };

      it('drops a non-catalogue / entity-shaped id from the LLM egress payload', async () => {
        http.post.mockReturnValue(chat(JSON.stringify({ kind: 'answer', answer: 'ok' })));
        // A real catalogue module + an injected entity-shaped id + a cross-user ref.
        await service.resolve('q', [
          { id: 'inventory', title: 'Inventaire' },
          { id: '123', title: 'Patient record 123' },
          { id: 'user:42', title: 'Autre utilisateur' },
        ]);
        const catalogue = sentCatalogue();
        expect(catalogue).toContain('inventory');
        // The non-catalogue context never crossed the LiteLLM boundary.
        expect(catalogue).not.toContain('Patient record 123');
        expect(catalogue).not.toContain('user:42');
      });

      it('drops a proprietary-curated id not in the public catalogue', async () => {
        http.post.mockReturnValue(chat(JSON.stringify({ kind: 'answer', answer: 'ok' })));
        await service.resolve('q', [
          { id: 'bacteriology', title: 'Bacteriologie' },
          { id: 'bacdive-strain-7', title: 'Curated DSMZ strain' },
        ]);
        const catalogue = sentCatalogue();
        expect(catalogue).toContain('bacteriology');
        expect(catalogue).not.toContain('Curated DSMZ strain');
      });

      it('clarifies WITHOUT any LLM call when no item survives the egress filter', async () => {
        const r = await service.resolve('q', [
          { id: '123', title: 'Patient record 123' },
          { id: 'user:42', title: 'Autre utilisateur' },
        ]);
        expect(r.kind).toBe('clarify');
        expect(http.post).not.toHaveBeenCalled();
      });

      it('never auto-executes an audited action: an audited resolution is a navigation command only', async () => {
        // `validation` (QualityValidation approve/reject) is an audited class.
        expect(isAuditedActionModule('validation')).toBe(true);
        http.post.mockReturnValue(
          chat(JSON.stringify({ kind: 'command', commandId: 'validation' })),
        );
        const r = await service.resolve('valide le lot', [
          { id: 'validation', title: 'Validation qualité' },
        ]);
        // The resolver output vocabulary is closed (command|answer|clarify) with no
        // mutation verb: resolving to an audited module yields a navigation command,
        // not an execution. AiService has no controller/mutation dependency, so it
        // is structurally incapable of performing the audited action.
        expect(r).toEqual({ kind: 'command', commandId: 'validation' });
      });

      it('registers exactly the LOCAL-0010/0011 audited classes', () => {
        expect([...AUDITED_ACTION_MODULE_KEYS].sort((a, b) => a.localeCompare(b))).toEqual([
          'notebook',
          'oos-alert',
          'sop',
          'validation',
        ]);
      });

      // Consistency guard (not a security invariant): the egress filter dropping an
      // audited module is fail-safe — that module simply becomes unreachable via
      // `ask`, which is *more* restrictive, never a hole. This test just keeps the
      // two declarations coherent: an audited class is expected to stay navigable,
      // so a catalogue edit that removes an audited key trips here, not silently.
      it('keeps every audited module inside the public catalogue (egress allow-list)', () => {
        for (const key of AUDITED_ACTION_MODULE_KEYS) {
          expect(ALL_MODULE_KEYS.has(key)).toBe(true);
        }
      });
    });
  });

  // AgDR-LOCAL-0043 (#486) — every in-product AI action is journaled with
  // actorType='AI' + model provenance, org-scoped, no raw content.
  describe('AI-action journaling (AgDR-LOCAL-0043, #486)', () => {
    const items = [
      { id: 'bacteriology', title: 'Bacteriologie' },
      { id: 'inventory', title: 'Inventaire' },
    ];
    beforeEach(() => featureFlags.bool.mockReturnValue(true));

    it('journals a correction proposal with actorType=AI (model provenance, no raw text)', async () => {
      http.post.mockReturnValue(chat('Les chercheurs ont analysé les échantillons.'));

      await service.correctText('Les chercheur on analyser les echantillon.', 'fr', 1n);

      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: 'AI',
          action: 'ai.correction.proposed',
          organizationId: 1n,
          payload: expect.objectContaining({ surface: 'correction', aiGenerated: true }),
        }),
      );
      // No raw user text is persisted in the audit payload.
      const payload = (audit.record.mock.calls[0]![0] as { payload: Record<string, unknown> })
        .payload;
      expect(JSON.stringify(payload)).not.toContain('chercheur');
    });

    it('does NOT journal a no-op correction (0 corrections)', async () => {
      http.post.mockReturnValue(chat('   '));
      await service.correctText('texte', 'fr', 1n);
      expect(audit.record).not.toHaveBeenCalled();
    });

    it('journals an ask COMMAND proposal with actorType=AI', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'command', commandId: 'inventory' })));

      await service.resolve('montre mon stock', items, 'fr', 1n);

      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: 'AI',
          action: 'ai.ask.proposed',
          organizationId: 1n,
          payload: expect.objectContaining({ surface: 'ask', commandId: 'inventory' }),
        }),
      );
    });

    it('does NOT journal an ask answer/clarify (no proposed action on a record)', async () => {
      http.post.mockReturnValue(chat(JSON.stringify({ kind: 'answer', answer: 'ok' })));
      await service.resolve('q', items, 'fr', 1n);
      expect(audit.record).not.toHaveBeenCalled();
    });
  });
});
