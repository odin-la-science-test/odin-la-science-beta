---
id: AgDR-0237
timestamp: 2026-06-12T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications: []
---

# Auditable AI-action provenance + mandatory human sign-off — machine-vs-human actor in the tamper-evident log, AI prepares and a human signs off

> In the context of AI features touching regulated records, I decided every AI action is journaled as an `actorType=AI` ALCOA+ audit record (model id/version, prompt-context ref), outputs are AI-marked (EU AI Act Art. 50), and audited-record changes stay prepared-not-committed until human e-sign-off (AgDR-0235, Art. 14), to achieve human-accountable provenance, accepting the AI proposes but never terminally authors.

## Context

The durable provenance of an AI action is **the audit record, not a content watermark**. A watermark is strippable and Art. 50's machine-marking is a transparency add-on; a tamper-evident audit row is the legally-retained, attributable evidence of *who* acted. This kernel makes the audit log the canonical AI-provenance surface and binds it to a human-accountability transfer.

The mechanism rests on already-paved substrates and must not contradict them:

- **Immutable tamper-evident audit log** (the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) pattern): an AI action is written as a dotted action (`ai.<surface>.proposed`, `ai.<surface>.applied`) with `actorType=AI`; the per-row hash chain gives the Annex 11 §9 / Part 11 §11.10(e) *"secure, computer-generated, time-stamped audit trail … available for review"*. This kernel adds an **actorType discriminator** `{ human, ai, system }` (many consumers today carry only `user | guest | system`, with no `ai` value) plus an AI-provenance payload. It is **no storage change** to [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) — the same row shape, a widened actor enum, and new payload keys.
- **Regulated e-signature mechanism** (the [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) pattern): the mandatory human sign-off **is** a `SignatureManifest` (meaning `reviewed` / `approved`) over the AI-proposed content. This kernel is the **trigger** ("an AI action on an audited record requires a sign-off before it becomes a record of action"); [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) is the **mechanism** of that sign-off. The two compose; they do not overlap.
- **AI governance / model-provenance stack** (the AIBOM model-provenance pattern and an LLM-gateway with redaction): supplies the model id/version recorded per action and the redaction boundary, so the audit payload references a model and a prompt-context handle — never raw prompt content.

This kernel is explicitly **distinct from [AgDR-0166](AgDR-0166-ai-generated-code-provenance.md)** (AI-generated *code* provenance via a `Co-Authored-By` Git trailer). That is **dev-time** authorship of *source code* by a *coding agent* in *Git history*; this kernel is **runtime** provenance of *product actions on customer records* by an *in-product AI feature* in the *audit log*. Different actor, different artifact, different log. [AgDR-0166](AgDR-0166-ai-generated-code-provenance.md) is cited to disclaim overlap and to inherit its *"provenance, not watermark"* philosophy.

This kernel **extends, never overturns**, the ask-mode invariant that an AI *prepares* and a human *confirms / executes*: where that invariant was an ephemeral UI gate, this kernel makes the AI proposal a journaled `actorType=AI` record and the human confirm a recorded, signed ALCOA+ event.

**Generalizable (Gate B = PAVED).** "Journal every AI action as a machine-attributed ALCOA+ record + mark AI outputs (Art. 50) + require a human sign-off that transfers responsibility (Art. 14)" is exactly what the EU AI Act and the FDA / Health-Canada / MHRA GMLP demand of **any** regulated-domain SaaS with an AI feature (e-QMS, ELN/LIMS, clinical, fintech approvals, legal review). That makes it a paved kernel; because consumer `docs/agdr/` mirrors are immutable ([AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md)), it is authored here in spr and re-vendored downstream. Reached by forced retrieval over the corpus per [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md); the LOCAL/PAVED split follows [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md).

**What is OUT of this kernel** (pushed to each consumer's LOCAL mapping): the concrete AI surfaces it applies to, the closed AI-action vocabulary, the actorType column migration, and the readiness/score/display wiring.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **B — actorType discriminator on the audit log + AI-provenance payload (model id/version, prompt-context ref) + Art. 50 machine-marking on AI outputs + mandatory human sign-off (the AgDR-0235 manifest) before an AI action becomes an audited record of action (chosen)** | Satisfies Art. 50 (marking) + Art. 14 (oversight) + GMLP Human-AI-Team + ALCOA+ *Attributable* / Part 11 §11.10(e) verbatim; reuses the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) log + [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) signature + the model-provenance vocabulary already paved; provenance is the durable tamper-evident row, not a strippable watermark; the AI can propose but never be the terminal author | One audit-schema delta (actorType enum widen + payload keys); a sign-off step adds intended friction on AI-proposed mutations |
| A — Content watermark / metadata tag only on AI outputs | Cheap; meets the letter of Art. 50 marking | Watermarks are strippable and are NOT a record of *who* acted; fails ALCOA+ *Attributable* + Art. 14 oversight; no human-accountability transfer |
| C — actorType journaling but NO mandatory sign-off (the AI commits directly, logged) | Full provenance trail | Lets an AI be the terminal author of an audited record — violates Art. 14 §4(d) (disregard/override/reverse) + the GMLP Human-AI-Team principle; an AI would sign/validate a regulated record (OWASP LLM06 excessive agency) |
| D — Block all AI on any regulated surface | Zero agency risk | Throws away the copilot value on exactly the surfaces where it helps; over-broad |

## Decision

Chosen: **Option B — the auditable-AI-action + mandatory-human-sign-off kernel** — because journaled provenance plus prepared-not-committed sign-off is the only shape that keeps a human terminally accountable (EU AI Act Art. 14) without forbidding AI assistance. It has three parts:

1. **Machine-attributed AI action records.** Every AI action is journaled in the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) immutable log with `actorType=AI` and a payload `{ modelId, modelVersion, promptContextRef, surface }` (the model id/version drawn from the AIBOM model-provenance vocabulary; **no raw prompt content stored** — a reference, redaction at the LLM-gateway boundary). This is the ALCOA+ *Attributable* axis applied to the machine: *"it should be possible to identify the individual … that performed a recorded task"* (PIC/S PI 041-1) and the Part 11 §11.10(e) *"secure, computer-generated, time-stamped audit trail"*.
2. **Art. 50 output marking.** AI-generated or AI-manipulated outputs are marked machine-readable as AI-produced, per Art. 50(2): providers *"shall ensure that the outputs of the AI system are marked in a machine-readable format and detectable as artificially generated or manipulated"* (applicable 2 Aug 2026, Art. 113). The audit row IS the canonical marking; any user-facing export carries an `aiGenerated` flag.
3. **Mandatory human sign-off transfers responsibility (Art. 14).** An AI action that proposes a change to an **audited record** is **prepared-not-committed**: it is journaled `ai.<surface>.proposed` (`actorType=AI`) and becomes a record of action only after a human review/sign-off — an [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) `SignatureManifest` (meaning `reviewed` / `approved`) over the AI-proposed content — at which point a paired `actorType=human` row (the signer) carries responsibility. This realises Art. 14 §4(d) (*"decide … not to use … or to otherwise disregard, override or reverse the output"*), §4(b) automation-bias awareness, and the FDA/HC/MHRA GMLP Principle 7 *"Focus … on the Performance of the Human-AI Team"*. The AI **proposes**; the human is the **terminal author**.

Generic schema shape the kernel pins (the consumer maps its surfaces + action vocabulary):

```prisma
enum AuditActorType { HUMAN AI SYSTEM }   // widens a string 'user | guest | system' where present; legacy 'user' aliases HUMAN

// audit payload for actorType=AI rows:
//   { modelId, modelVersion, promptContextRef, surface, aiGenerated: true }
// human sign-off = a SignatureManifest (AgDR-0235) over the AI-proposed content (meaning REVIEWED | APPROVED)
```

**Reversibility:** the actorType widening + payload keys are additive (HUMAN aliases the prior `user`); the sign-off gate is a clean two-way door at the service layer. Landing it before AI features touch real records avoids a future backfill that would have to *guess* whether a historical action was AI or human — provenance that ALCOA+ *Original* forbids reconstructing.

## Consequences

- **Schema:** widen the audit actorType to `{ HUMAN, AI, SYSTEM }`; AI rows carry the provenance payload. Legacy `user` maps to `HUMAN`. No new table, no change to the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) hash-chain / Merkle / crypto-shred stack.
- **AI-action flow:** an AI surface writes `ai.<surface>.proposed` (`actorType=AI`) BEFORE any mutation; on a human sign-off (the [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) re-auth + manifest) the change commits and an `actorType=HUMAN` row records the responsible person. A rejected proposal commits nothing.
- **Display + export:** consumers surface the actorType (human-vs-AI) on their audit-trail / activity views and carry an `aiGenerated` marker in any sealed export ([AgDR-0236](AgDR-0236-tamper-evident-audit-review-and-sealed-verifiable-export.md), Art. 50). Auditors can answer *"which records were AI-proposed, and who signed them off"*.
- **Trip-wire — Art. 50 exemptions:** the editorial-review / law-enforcement exemptions (Art. 50(4)) are consumer-domain; the kernel marks by default.
- **Trip-wire — high-risk classification:** if a consumer's AI surface is an Art. 6 high-risk system, the full Art. 14 oversight + Art. 11 documentation regime attaches; the kernel delivers the audit-trail + sign-off substrate, not the full QMS.
- **Trip-wire — sign-off assurance tier:** the human sign-off inherits the [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) AdES posture (not QES) — sufficient unless a consumer contractually requires Qualified signatures.
- **Consumers:** each LOCAL maps its concrete AI surfaces (NL resolver, text corrector, copilot), the action vocabulary, the actorType migration, and the readiness/score/display wiring; the LOCAL H1 cites "(applies AgDR-0237)".

## Baseline & Deviations

**Baseline:** [EU AI Act (Regulation (EU) 2024/1689) Art. 50 — transparency obligations](https://artificialintelligenceact.eu/article/50/) + [Art. 14 — human oversight](https://artificialintelligenceact.eu/article/14/) + [FDA / Health-Canada / MHRA — Good Machine Learning Practice for Medical Device Development: Guiding Principles (Oct 2021)](https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles) + [PIC/S PI 041-1 — Good Practices for Data Management & Integrity (ALCOA+ *Attributable*)](https://picscheme.org/docview/4234) + [FDA 21 CFR Part 11 §11.10(e)](https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://artificialintelligenceact.eu/article/50/
**SourceTier:** standards-body
**Alignment:** Full (on the mechanism — marking + oversight + attribution)

**Verified aspects:**

- **Output marking** — Art. 50(2): providers *"shall ensure that the outputs of the AI system are marked in a machine-readable format and detectable as artificially generated or manipulated"*; deployer text-disclosure under Art. 50(4); applicable 2 Aug 2026 (Art. 113) → the `actorType=AI` audit row + the `aiGenerated` export flag.
- **Human oversight** — Art. 14 §1 systems *"can be effectively overseen by natural persons"*; §4(b) automation-bias awareness; §4(d) *"decide … not to use … or to otherwise disregard, override or reverse the output"* → the prepared-not-committed proposal + mandatory sign-off.
- **Human-AI team** — FDA/HC/MHRA GMLP Principle 7 *"Focus … on the Performance of the Human-AI Team"*, Principle 9 *"Users Are Provided Clear, Essential Information"* → the human is the terminal author; AI provenance is surfaced.
- **Attribution / audit trail** — PIC/S PI 041-1 ALCOA+ *Attributable* (*"it should be possible to identify the individual … that performed a recorded task"*); Part 11 §11.10(e) *"secure, computer-generated, time-stamped audit trail"* → the `actorType` discriminator on the hash-chained log.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| ------ | ----------------------- | ---------- | --------- |
| Sign-off assurance tier | Some regulated regimes accept only a Qualified signature for terminal approval | AdES-class sign-off (per [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md)) on the human responsibility-transfer | Art. 14 demands effective oversight + an attributable human act, not a qualified certificate; AdES clears the bar. QES is a [AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md) trip-wire on contractual demand |
| AI output marking | Art. 50 frames marking as a content-level technical mark (e.g. watermark / metadata) | The canonical mark is the tamper-evident audit row; the content `aiGenerated` flag is the travelling marker | A watermark is strippable and is not a record of *who* acted; the audit row is the durable, attributable provenance, with the content flag as the Art. 50 interoperability skin |

## Artifacts

- This AgDR (paved kernel)
- [EU AI Act Art. 50 — Transparency obligations](https://artificialintelligenceact.eu/article/50/) — standards-body (primary legislation) — §50(2) machine-readable AI-output marking, §50(4) deployer text-disclosure (applies 2 Aug 2026 per Art. 113)
- [EU AI Act Art. 14 — Human oversight](https://artificialintelligenceact.eu/article/14/) — standards-body (primary legislation) — §1 effective oversight, §4(b) automation-bias, §4(d) disregard/override/reverse, §4(e) stop button
- [FDA / Health-Canada / MHRA — Good Machine Learning Practice: 10 Guiding Principles (Oct 2021)](https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles) — standards-body — Principle 7 Human-AI Team, Principle 9 essential information, Principle 10 deployed-model monitoring
- [FDA — AI-Enabled Device Software Functions: Lifecycle Management & Marketing Submission (draft, 7 Jan 2025, Federal Register)](https://www.federalregister.gov/documents/2025/01/07/2024-31543/artificial-intelligence-enabled-device-software-functions-lifecycle-management-and-marketing) — regulator-guidance — total-product-lifecycle + human-oversight recommendations
- [PIC/S PI 041-1 — Good Practices for Data Management & Integrity (ALCOA+)](https://picscheme.org/docview/4234) — standards-body — *Attributable* identifies the actor that performed a recorded task
- [EU GMP Annex 11 §9 (audit trails) / §14 (e-signature)](https://health.ec.europa.eu/system/files/2016-11/annex11_01-2011_en_0.pdf) — standards-body — audit-trail who/what/when + signature linkage
- [FDA 21 CFR Part 11 §11.10(e)](https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml) — standards-body — secure computer-generated time-stamped audit trails
- Substrate AgDRs (paved): the immutable tamper-evident audit log ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) pattern) the AI action journals into; the regulated e-signature mechanism ([AgDR-0235](AgDR-0235-regulated-electronic-signature-mechanism.md)) that realises the mandatory human sign-off; the audit-review + sealed-export surface ([AgDR-0236](AgDR-0236-tamper-evident-audit-review-and-sealed-verifiable-export.md)) the human-vs-AI provenance travels in.
- Disclaim-overlap: [AgDR-0166](AgDR-0166-ai-generated-code-provenance.md) (AI-generated *code* provenance — dev-time Git authorship, a different actor / artifact / log; this kernel is runtime customer-record provenance in the audit log).
- Mechanism-extraction governance: [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md) (LOCAL/PAVED split), [AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md) (immutable vendored mirror → paved kernel authored upstream), [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (forced-retrieval grounding).
- Consumer LOCAL mapping: each downstream consumer applies this kernel to its concrete AI surfaces (NL resolver, text corrector, copilot), its closed AI-action vocabulary, the audit actorType migration, and the human-vs-AI display / sealed-export / readiness-score wiring — none of which belongs in this consumer-neutral kernel.
</content>
</invoke>
