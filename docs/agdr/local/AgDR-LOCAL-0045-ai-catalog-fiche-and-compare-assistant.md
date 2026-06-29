---
id: AgDR-LOCAL-0045
timestamp: 2026-06-16T19:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: proposed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: test
    invocation: automated
    script: apps/api/src/modules/ai/ai.service.spec.ts
---

# AI catalog "fiche" & compare assistant — OLS binding (applies AgDR-0217)

> In the context of an associate request for an AI returning a species "fiche" and comparing two species, facing the temptation of RAG/free-form answers over scientific data, I decided a **tool-augmented** assistant: the LLM resolves natural language into a **typed catalog search/compare** the app renders, keeping catalog content out of the prompt, honouring the EU egress binding. Two-way door.

## Context

- **The request (associate, 2026-06-14):** "an AI assistant that lets us search the DBs — ask for a bacterium and it returns its fiche; ask to compare and it gives the differences." The associate explicitly was unsure whether it is feasible.
- **Feasibility — yes, on the existing stack, in one shape only.** [AgDR-0217](../AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) (paved) already resolves NL → a declared command/provider (`kind ∈ {command, search, compare, answer, clarify}`) that the **app** executes; the EU self-hosted inference boundary + egress binding are set by [AgDR-LOCAL-0029](AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md) (and the EU corrector posture by [AgDR-0206](../AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md), model AgDR-0218 / engine AgDR-0219).
- **Why the naive shape is forbidden (the associate's instinct is right).** Pasting fiche content into the prompt so the model answers/compares is (1) blocked by LOCAL-0029 §3 + the egress test ([`ai.service.spec.ts`](../../../apps/api/src/modules/ai/ai.service.spec.ts)) — proprietary curated catalogue data (BacDive-derived, [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)) must not egress — and (2) hallucination-prone on regulated science (the augment-never-replace discipline of [AgDR-LOCAL-0009](AgDR-LOCAL-0009-scientific-identification-framework.md)).
- **A generic comparison system ALREADY exists (client-side, no AI).** `apps/web/src/stores/comparison-store.ts` + `apps/web/src/components/modules/shared/comparison-*` render a **field-by-field comparison** of the **selected** collection items in the bottom panel, with the field set **derived from each module's `CardConfig`** via `createComparisonConfigFromCard` (DRY — any collection module gets comparison for free). It is **client-side over already-fetched records** — there is **no backend `compare` endpoint, and none is needed**. The "fiche" is the existing collection **detail panel/surface**. So the deterministic half of this feature is **already built**; only the AI front door + the catalog data are new.
- **Two real data dependencies (state of the code):** the **rich bacterium fiche/comparison** is limited to the flat clinical `Bacterium` fields until the BacDive `Taxon`/`BacterialStrain` migration (gated on the DSMZ commercial-licence, issue #10 / [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)); and **"compare two viruses" is not buildable** until the virology module + `ViralTaxon`/`ViralStrain` ship ([AgDR-LOCAL-0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md)).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Tool-augmented: LLM resolves NL → a typed catalog `search`/`compare`; the app fetches + renders the fiche / field-by-field diff (chosen)** | Honours LOCAL-0029 §3 egress by construction (content stays app-side); deterministic + auditable + interpretable; the compare/fiche is independently useful **without** the LLM; reuses AgDR-0217 `resolve()` verbatim; 0 innovation tokens | Needs the deterministic compare endpoint + (for virus) the virology data first; the NL layer is a thin add-on |
| B — RAG over fiche text (retrieve chunks → prompt → free-text answer) | Conversational | Contradicts the executed LOCAL-0029 §3 + the egress test (BacDive content must not egress); non-deterministic / hallucination-prone on a scientific fiche; drags in an embeddings/vector stack with no AgDR |
| C — Free-form LLM answers from model weights (no retrieval) | Cheapest to wire | Scientific fabrication risk on a regulated-lab product; no source-of-truth grounding; violates AgDR-0217 §6 (answers grounded over authorized providers) |
| D — Deterministic compare/fiche UI only, **no** AI front door | Zero AI risk; fully interpretable | Leaves the "ask in natural language" friction — but this **is** Layer 1 of Option A (its prerequisite), so it is not a rival, it is the first half |

## Decision

Chosen: **Option A**, built in **two layers** because value must land before any AI risk:

- **Layer 1 — deterministic comparison: ALREADY EXISTS, reuse it (no new endpoint).** OLS already ships a generic client-side comparison (`comparison-store.ts` + `components/modules/shared/comparison-*`), config-derived from each module's `CardConfig` (`createComparisonConfigFromCard`), selection-driven, rendered in the bottom panel; the "fiche" is the existing collection detail panel/surface. The catalog modules get comparison **for free** by declaring their `CardConfig` (pure-implementation; **no backend `/compare` endpoint, no diff DTO, no orval change**). This is independently useful and works with **zero AI**.
- **Layer 2 — the NL front door (this AgDR's governed surface).** Reuse [AgDR-0217](../AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) `resolve()`: the `search`/`compare` resolution maps "fiche of E. coli" / "compare staph aureus and epidermidis" → the LLM emits **the entity names/IDs only**; the app fetches those records via the existing `search`/`findById` and **drives the existing UI** — opening the collection **detail panel** (fiche) or the **comparison-store** (the existing field-by-field comparison) with the resolved items. The model never receives record content (it stays client-side), honouring LOCAL-0029 §3 (rewritten to bless this path). The assistant is **read-only** — no audited mutation, so the LOCAL-0029 confirm-gate registry is not engaged; AI provenance journaled `actorType=AI` per [AgDR-LOCAL-0043](AgDR-LOCAL-0043-auditable-ai-action-provenance-and-human-signoff.md). Unleash-gated, EU-model-allowlist, fail-closed — exactly like the existing surfaces.

This is a **net-new LOCAL mapping** of the paved AgDR-0217 (H1 cites it) per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md); the generic "catalog retrieval/compare stays app-side" refinement was rewritten-over into AgDR-0217 itself (paved, in spr), not duplicated here.

## Consequences

- The associate gets the feature, in the only EU-sovereignty-compliant shape; the deterministic compare/fiche is useful even if the AI layer is flagged off.
- No new audited-mutation surface (read-only) → no extension of the LOCAL-0029 confirm-gate is needed now.
- **Trip-wires:**
  - **(a) Free vs paid — DECIDED by the freemium rule, not an open fact** ([AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) / paved parent [AgDR-0216](../AgDR-0216-freemium-feature-gating-policy.md)). The assistant **reads/consumes the public catalogue** (Atlas — data axis = free) as a **single-player** enhanced search/browse (the *"Browse, search the catalogue → Free, core value/acquisition"* row of LOCAL-0028's map) → **FREE**. Gating it would be the *"put innovation behind a paywall"* / *"gate virality & habit"* mistake LOCAL-0028 explicitly rejects (Verna/OpenView). **Value-metric escape hatch** (LOCAL-0028 §4 + trip-wire (c)): if AI inference cost/abuse appears in telemetry, **cap** the free tier on a value metric (e.g. N assistant queries/period), uncapped in PRO — never a binary paywall. It crosses to **PRO only if** it later operates over **OLS-proprietary/certified data** (data axis) or does **bulk extraction at scale / team** use (action axis).
  - **(b) Virus compare blocked on the virology module.** "Compare two viruses" cannot ship until [AgDR-LOCAL-0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md) lands the `ViralTaxon`/`ViralStrain` models.
  - **(c) Rich bacterium fiche blocked on the BacDive migration.** Until the `Taxon`/`BacterialStrain` refactor (gated on #10 / [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)), the fiche/compare is limited to the flat clinical `Bacterium` fields.
  - **(d) Any future `ask → execute a mutation` extension** (e.g. "tag this strain") MUST consult the LOCAL-0029 §1 confirm-gate registry — out of scope here (read-only assistant).
  - **(e) Self-host tool-calling reliability.** Mistral self-host function-calling adherence should be eval'd (AgDR-0218 flags small-model over-generation) before the NL layer is relied upon; the deterministic Layer 1 has no such dependency.
- **Status `proposed`:** the shape is forced by existing executed AgDRs (LOCAL-0029 egress + 0217), but PO confirmation of the feature + the free/paid fact (trip-wire (a)) are pending → execute on validation.

## Baseline & Deviations

**Baseline:** [AgDR-0217](../AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) (NL→declared-action resolution, app-executes) + [AgDR-LOCAL-0029](AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md) (EU egress binding) + [Anthropic — Tool use with Claude](https://platform.claude.com/docs/en/docs/build-with-claude/tool-use/overview) — **Accessed:** 2026-06-16
**Archived:** https://web.archive.org/web/20251228043841/https://platform.claude.com/docs/en/docs/build-with-claude/tool-use/overview
**SourceTier:** vendor-docs
**Alignment:** Full (the assistant is a strict application of AgDR-0217 `search`/`compare` under the LOCAL-0029 egress binding; no deviation)

**Verified aspects:**

- **NL → typed action, app-executes:** Anthropic tool-use is exactly "the model returns a structured call your application executes" — the assistant emits a typed catalog query, never free-form catalog content.
- **Egress honoured:** LOCAL-0029 §3 (rewritten) confirms catalog content stays app-side; the egress test (`ai.service.spec.ts`) is the mechanical check.
- **No hallucinated science:** retrieval is deterministic (Prisma), the LLM only resolves intent — consistent with AgDR-LOCAL-0009's augment-never-replace rule.

## Artifacts

- This AgDR
- [Anthropic — Tool use with Claude (overview)](https://platform.claude.com/docs/en/docs/build-with-claude/tool-use/overview) — vendor-docs — the NL→declared-action→app-executes mechanism
- [Mistral — Function calling](https://docs.mistral.ai/capabilities/function_calling/) — vendor-docs — the self-host tool-calling capability Layer 2 relies on (reliability to eval, trip-wire (e))
- [OWASP — LLM06:2025 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) — standards-body — read-only / least-privilege posture
- Related AgDRs:
  - [AgDR-0217](../AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) — the paved resolution kernel this maps (rewritten in spr to add `compare` + content-stays-app-side)
  - [AgDR-LOCAL-0029](AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md) — EU egress binding (§3 rewritten to bless the fiche/compare path)
  - [AgDR-LOCAL-0043](AgDR-LOCAL-0043-auditable-ai-action-provenance-and-human-signoff.md) — AI provenance journaling (`actorType=AI`)
  - [AgDR-LOCAL-0009](AgDR-LOCAL-0009-scientific-identification-framework.md) — augment-never-replace scientific discipline
  - [AgDR-LOCAL-0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md) — virology catalog (virus compare depends on it)
  - [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) — BacDive (rich bacterium fiche depends on its migration)
  - [AgDR-LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) — the collection `CardConfig` that drives the existing (reused) comparison
  - [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) — freemium gating (free-vs-paid trip-wire)
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — the LOCAL override this exercises (net-new mapping, no `supersedes:`)