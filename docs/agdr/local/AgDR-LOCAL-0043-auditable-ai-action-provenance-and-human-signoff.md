---
id: AgDR-LOCAL-0043
timestamp: 2026-06-12T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-06-12
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/src/common/audit/audit.service.ts
governs:
  - apps/api/src/common/audit/**
  - apps/api/src/modules/ai/**
  - apps/web/src/features/inspection/**
---

# AI-action provenance + mandatory human sign-off on OLS records (applies AgDR-0237)

> In the context of OLS's regulated-lab beta, facing AI surfaces acting on lab records with no AI actor in the audit log, I decided to apply AgDR-0237 (actorType HUMAN/AI/SYSTEM, AI actions journaled with model id/version, AI outputs marked, human sign-off before AI-proposed changes commit), to achieve EU AI Act Art. 50/14 and ALCOA+ conformance, accepting an audit-schema migration.

## Context

- OLS's beta targets first paying regulated / sovereign EU labs (hospital biologie médicale, accredited, GxP-adjacent); "pass your inspection" is the wedge (AgDR-LOCAL-0038 §Context). Two in-product AI surfaces already act on lab records — the natural-language `ask` action resolver (AgDR-LOCAL-0029 / AgDR-0217) and the text corrector (AgDR-0206) — yet **neither is journaled**.
- **The named-but-unimplemented gap.** AgDR-LOCAL-0038's narrative *names* an audit `actorType` of human / AI / system as the research conclusion, but the code implements only org-ownership + `createdById`. Today `apps/api/src/common/audit/audit.service.ts` declares `actorType: string // 'user' | 'guest' | 'system'` (NO `ai` value), `AuditLog.actorType` is an unconstrained `String @db.VarChar(20)` (no enum), and the AI module imports no `AuditService` and records nothing. This decision closes that gap.
- **Gate A (forced retrieval, AgDR-0182).** Substrate + prerequisites this maps onto and must not contradict:
  - **[AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)** (paved parent) — the immutable, hash-chained, tamper-evident AuditLog this kernel writes into. The AI action is journaled as a dotted action (`ai.<surface>.proposed`, `ai.<surface>.applied`) with `actorType=AI`; the hash chain gives the Annex 11 §9 / Part 11 §11.10(e) "secure, computer-generated, time-stamped audit trail". No storage change — same row shape, new `actorType` value + AI-provenance payload keys.
  - **[AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md)** (anchor + gap) — `createdById` is the human who signs off; this decision adds the `ai` `actorType` it names but never implemented. Builds on 0038, does not contradict it.
  - **[AgDR-LOCAL-0029](AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md)** + **[AgDR-0217](../AgDR-0217-ai-resolution-layer-over-command-palette-spi.md)** (primary OLS surface) — already say sensitive / audited actions are "prepared-not-executed, a human confirms" and the `ask` resolver emits no mutation verb. This decision makes that confirm-step a *recorded, signed* ALCOA+ event rather than an ephemeral UI gate; it does not re-decide the resolution policy or the egress / region boundary.
  - **[AgDR-LOCAL-0039](AgDR-LOCAL-0039-regulated-electronic-signatures-ols-records.md)** + **AgDR-0235** (the sign-off mechanism; the spr kernel is written upstream and re-vendored per AgDR-0223, so it is cited by id, not yet linked here) — the mandatory human review / sign-off IS a `SignatureManifest` (meaning `REVIEWED` / `APPROVED`) over the AI-proposed content. This decision supplies the *trigger*; AgDR-0235 / LOCAL-0039 supplies the *mechanism*. Clean composition, no overlap.
  - **[AgDR-LOCAL-0040](AgDR-LOCAL-0040-inspection-evidence-layer-audit-review-sealed-export-readiness-score.md)** + **AgDR-0236** (display + export surface; the spr kernel is cited by id, written upstream) — human-vs-AI provenance is surfaced on the 0040 review screen (filter / column by `actorType`) and travels in the 0236 sealed export; the readiness score gains an "AI actions reviewed / signed-off coverage" axis (Art. 14 oversight evidence). Extends 0040's score inputs + screen columns; no new screen.
  - **[AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md)** (render site) — the per-entity 'Audit trail' panel renders `actorType=AI` rows distinctly. Extends 0032's projection to carry + display the discriminator; no new overlay.
  - **[AgDR-0206](../AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md)** (second AI surface) — an AI text correction applied to a regulated field is an AI action, journaled `actorType=AI`; the accepted correction is a human act. Extends 0206's path with journaling + sign-off binding; does not change the corrector choice.
  - **[AgDR-0165](../AgDR-0165-aibom-mcp-plugin-model-provenance.md)** (model vocabulary) — supplies the model id / version recorded in the AI-action payload. Reuse, no overlap.
- **Distinct from [AgDR-0166](../AgDR-0166-ai-generated-code-provenance.md)** (AI-generated *code* provenance via a `Co-Authored-By` git trailer): that is dev-time authorship of *source code* by a *coding agent* in *git history*; this is runtime provenance of *actions on customer records* by an *in-product AI feature* in the *audit log*. Different actor, artifact, and log — 0166 is cited only to disclaim overlap.
- **Gate B (AgDR-0006 generalizability).** The generic mechanism — an `actorType` discriminator + AI-provenance payload + Art. 50 output marking + a mandatory human sign-off that transfers responsibility — is consumer-neutral and ships UPSTREAM as the paved AgDR-0237 (OLS `docs/agdr/` is an immutable vendored mirror per AgDR-0223; a paved AgDR cannot be authored here). The concrete OLS AI surfaces, the action vocabulary, the `actorType` migration, and the readiness / score / display wiring are OLS's regulated-lab business domain → this net-new LOCAL, whose H1 cites "(applies AgDR-0237)".

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — Apply AgDR-0237: widen `actorType` to `{ HUMAN, AI, SYSTEM }`, journal every `ask` / correction AI action with model id/version, mark AI outputs, require an AgDR-LOCAL-0039 sign-off before any AI-proposed change to an audited record commits (chosen)** | Closes the AgDR-LOCAL-0038 named-but-unimplemented gap; satisfies EU AI Act Art. 50 (marking) + Art. 14 (oversight) + GMLP Human-AI-Team + ALCOA+ Attributable / Part 11 §11.10(e); reuses AgDR-0136 + LOCAL-0039 + 0165 already on the road; the AI can propose but never be the terminal author of a record | One audit-schema delta (enum widen + payload keys); the sign-off adds intended friction on AI-proposed mutations |
| B — Mark AI outputs only (a content tag / watermark), no journaling, no sign-off | Cheap; meets the letter of Art. 50 marking | A tag is strippable and is NOT a record of WHO acted; fails ALCOA+ Attributable + Art. 14 oversight; no human-accountability transfer |
| C — Journal `actorType=AI` but let the AI commit directly (no mandatory sign-off) | Full provenance trail | Lets an AI be the terminal author of an audited record — violates Art. 14 §4(d) override / oversight + GMLP Human-AI-Team; an AI would validate a regulated record (OWASP LLM06 excessive agency) |
| D — Block all AI on every regulated surface | Zero agency risk | Throws away the `ask` / corrector value on exactly the surfaces where it helps; over-broad |

## Decision

Chosen **Option A** — OLS applies AgDR-0237, because the official sources are unanimous that an AI action gains durable provenance from the **tamper-evident audit record, not a content watermark**, and that an AI output must be **marked** (transparency) while a **human stays accountable** (oversight). EU AI Act Art. 50(2): providers "shall ensure that the outputs … are marked in a machine-readable format and detectable as artificially generated or manipulated" (applies 2 Aug 2026 per Art. 113). EU AI Act Art. 14 §1 requires systems "designed … that they can be effectively overseen by natural persons" and §4(d) that the overseer can "decide … not to use … or to otherwise disregard, override or reverse the output". The FDA / Health Canada / MHRA *Good Machine Learning Practice* Guiding Principles (Oct 2021) Principle 7 demands a focus "on the Performance of the Human-AI Team". ALCOA+ *Attributable* (PIC/S PI 041-1) requires that "it should be possible to identify the individual … that performed a recorded task". Option B cannot satisfy Attributable + oversight; Option C lets the AI be the terminal author, violating Art. 14.

OLS specifics:

1. **Widen the audit `actorType`.** `AuditService` + `AuditLog.actorType` become `{ HUMAN, AI, SYSTEM }` (legacy `user` → `HUMAN`, `guest` → `HUMAN`, `system` → `SYSTEM`). The widening is additive; `HUMAN` aliases the prior `user`.
2. **Journal every AI action.** The AI module (`apps/api/src/modules/ai/ai.service.ts`) — currently importing NO `AuditService` — calls `AuditService.record({ actorType: 'AI', action: 'ai.ask.proposed' | 'ai.correction.proposed', payload: { modelId, modelVersion, surface } })` on every resolve / correction (model id / version per AgDR-0165; no raw prompt content stored — a reference only, redaction per AgDR-0174). This is the ALCOA+ *Attributable* axis applied to the machine.
3. **Art. 50 output marking.** AI-generated / manipulated outputs carry an `aiGenerated` marker; the audit row is the canonical machine-readable marking, and any user-facing / exported artifact carries the flag.
4. **Mandatory human sign-off transfers responsibility (Art. 14).** Any AI proposal touching `NotebookEntry` / `StandardProcedure` / `QualityValidation` is **prepared-not-committed**: it is journaled `ai.<surface>.proposed` (`actorType=AI`) and becomes a record of action only after an AgDR-LOCAL-0039 sign-off (a `SignatureManifest`, meaning `REVIEWED` / `APPROVED`), at which point a paired `actorType=HUMAN` row (the `createdById` / signer) carries responsibility. A rejected proposal commits nothing. The AI **proposes**; the human is the **terminal author**.
5. **Surface + export + score.** The AgDR-LOCAL-0032 audit-trail panel + AgDR-LOCAL-0040 review screen filter / column by `actorType`; the AgDR-LOCAL-0040 sealed export carries `aiGenerated`; the readiness score gains an "AI actions reviewed / signed-off coverage" axis (Art. 14 oversight evidence).

Generic schema shape (OLS maps the surfaces + action vocabulary):

```prisma
enum AuditActorType { HUMAN AI SYSTEM }   // replaces the string 'user|guest|system'
// audit payload for actorType=AI rows: { modelId, modelVersion, promptContextRef, surface, aiGenerated: true }
// human sign-off = a SignatureManifest (AgDR-LOCAL-0039) over the AI-proposed content (meaning REVIEWED|APPROVED)
```

**Reversibility (AgDR-0233):** the `actorType` widening + payload keys are additive (`HUMAN` aliases the prior `user`); the sign-off gate is a service-layer two-way door. Landing it before AI features touch real records avoids a backfill that would have to *guess* whether a historical action was AI or human — ALCOA+ *Original* forbids reconstructing provenance. Zero users in prod is the cheap moment (`CLAUDE.local.md` override: `pnpm prisma migrate reset`) — the enum + payload land with no backfill.

## Consequences

- **Schema migration** (build-phase, zero-users reset): widen the audit `actorType` to `{ HUMAN, AI, SYSTEM }`; AI rows carry the provenance payload `{ modelId, modelVersion, promptContextRef, surface, aiGenerated }`. Legacy `user` → `HUMAN`.
- **AI-action flow:** the `ask` resolver and the text corrector write `ai.<surface>.proposed` (`actorType=AI`) BEFORE any mutation; on a human sign-off (AgDR-LOCAL-0039 re-auth + manifest) the change commits and an `actorType=HUMAN` row records the responsible person. A rejected proposal commits nothing.
- **Display + export:** the AgDR-LOCAL-0032 panel + AgDR-LOCAL-0040 screen surface `actorType` (human-vs-AI); the AgDR-LOCAL-0040 sealed export carries `aiGenerated`. Auditors can answer "which records were AI-proposed and who signed them off".
- **Readiness score:** gains an "AI actions reviewed / signed-off coverage" axis. Honest trip-wire — the score marks AI-proposed-but-unsigned actions "partial", not green.
- **Trip-wire — Art. 50 exemptions:** editorial-review / law-enforcement exemptions (Art. 50(4)) are domain-specific; OLS marks AI outputs by default.
- **Trip-wire — high-risk classification:** if an OLS AI surface ever becomes an Art. 6 high-risk system, the full Art. 14 oversight + Art. 11 documentation regime attaches; this decision delivers the audit-trail + sign-off substrate, not the full QMS.
- **Docs same commit (AgDR-0147):** `conformite/` (Art. 50 / Art. 14 / GMLP mapping), `architecture/backend.md` (AI-action journaling + sign-off), `reference/modules.md`.

## Baseline & Deviations

**Baseline:** [EU AI Act (Reg. 2024/1689) Art. 50](https://artificialintelligenceact.eu/article/50/) + [Art. 14](https://artificialintelligenceact.eu/article/14/) + [FDA / Health Canada / MHRA — Good Machine Learning Practice Guiding Principles (2021)](https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles) + [PIC/S PI 041-1 — ALCOA+](https://picscheme.org/docview/4234) + [21 CFR Part 11 §11.10(e)](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://artificialintelligenceact.eu/article/50/
**SourceTier:** standards-body (EU AI Act articles are primary legislation)
**Alignment:** Full on the mechanism (marking + oversight + attribution).

**Verified aspects:**

- **AI outputs marked machine-readable** — EU AI Act Art. 50(2) "marked in a machine-readable format and detectable as artificially generated or manipulated" (applies 2 Aug 2026, Art. 113) → the `aiGenerated` marker + the audit row as canonical marking.
- **Human oversight transfers responsibility** — Art. 14 §1 (effective oversight) + §4(d) (disregard / override / reverse the output) + GMLP Principle 7 (Human-AI Team) → the mandatory AgDR-LOCAL-0039 sign-off; the AI proposes, the human is the terminal author.
- **AI action is attributable in a secure audit trail** — PIC/S PI 041-1 *Attributable* ("identify the individual … that performed a recorded task") + 21 CFR §11.10(e) "secure, computer-generated, time-stamped audit trail" → the `actorType=AI` row in the AgDR-0136 hash chain.

**Deviations:** ships AdES-class sign-off (per AgDR-LOCAL-0039 / AgDR-0235), not QES — sufficient unless a tenant contractually requires Qualified signatures. The FDA AI-enabled-device lifecycle DRAFT (7 Jan 2025, Federal Register) is cited as direction-of-travel, not a binding baseline. Scope limit (not a deviation): a high-risk Art. 6 classification would attach the full Art. 14 / Art. 11 regime, out of scope here.

## Artifacts

- This AgDR (OLS application)
- AgDR-0237 (the spr auditable-AI-actor + mandatory-human-sign-off kernel this applies — written upstream)
- [EU AI Act Art. 50](https://artificialintelligenceact.eu/article/50/) — standards-body (primary legislation) — machine-readable marking of AI outputs (applies 2 Aug 2026)
- [EU AI Act Art. 14](https://artificialintelligenceact.eu/article/14/) — standards-body (primary legislation) — human oversight (§4(d) disregard / override / reverse; §4(b) automation-bias awareness)
- [FDA / HC / MHRA — Good Machine Learning Practice Guiding Principles (2021)](https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles) — standards-body — Principle 7 "Performance of the Human-AI Team"
- [FDA — AI-Enabled Device Software Functions: Lifecycle Management (draft, 7 Jan 2025)](https://www.federalregister.gov/documents/2025/01/07/2024-31543/artificial-intelligence-enabled-device-software-functions-lifecycle-management-and-marketing) — regulator-guidance — total-product-lifecycle + human-oversight direction
- [PIC/S PI 041-1 — ALCOA+](https://picscheme.org/docview/4234) — standards-body — Attributable: identify the individual that performed a recorded task
- [21 CFR Part 11 §11.10(e)](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11) — standards-body — secure, computer-generated, time-stamped audit trail
- Related AgDRs: [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (the immutable AuditLog this journals into), [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) (anchor + gap — `createdById` is the human signer), [AgDR-LOCAL-0029](AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md) + [AgDR-0217](../AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) (the `ask` confirm-gate becomes a recorded sign-off), [AgDR-LOCAL-0039](AgDR-LOCAL-0039-regulated-electronic-signatures-ols-records.md) + AgDR-0235 (the sign-off mechanism — kernel upstream), [AgDR-LOCAL-0040](AgDR-LOCAL-0040-inspection-evidence-layer-audit-review-sealed-export-readiness-score.md) + AgDR-0236 (review screen + export + score axis — kernel upstream), [AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md) (per-entity provenance display), [AgDR-0206](../AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md) (the corrector surface), [AgDR-0165](../AgDR-0165-aibom-mcp-plugin-model-provenance.md) (model id vocabulary), [AgDR-0166](../AgDR-0166-ai-generated-code-provenance.md) (distinct — dev-time code authorship), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (LOCAL/PAVED split), [AgDR-0223](../AgDR-0223-paved-road-file-delivery-model.md) (immutable mirror → kernel upstream), [AgDR-0182](../AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (forced retrieval)