---
id: AgDR-LOCAL-0041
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
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/customer-needs-market-fit-rubric.md
governs:
  - fragments/checklists/customer-needs-market-fit-rubric.md
  - .claude/skills/needs-sweep/**
---

# Customer-needs / market-fit conformance rubric (applies AgDR-0222 / AgDR-0226) — ADVISE-ONLY, human-judgment oracle

> In the context of OLS needing an auditable oracle for "does the product fit its customers' needs", facing that the craft (AgDR-0154) and UX (AgDR-0226) rubrics cover code/experience but not need-fit, I decided a four-axis (PMF/JTBD/Kano/regulated-needs) two-tier conformance rubric, to achieve a systematic, sourced need-fit audit, accepting the strategic verdict stays human (advise-only, never an autonomous LLM verdict).

## Status note — ADVISE-ONLY, not an autonomous verdict (read first)

This rubric is a **structured input for a human-run audit** and an **advisory grounder**, nothing more. It sits squarely on the **layer-3 boundary** that [AgDR-0226](../AgDR-0226-ux-maturity-verification-skill.md) §Scope-boundary declares *inautomatisable* (strategic / user-need fit), precisely because [AgDR-0199](../AgDR-0199-pentest-as-dynamic-adversarial-verification.md) and [AgDR-0222](../AgDR-0222-fault-discovery-methodology-for-verification-skills.md) forbid an LLM adjudicating strategic / business-logic judgement. Therefore:

- **The product-market-fit / need-fit verdict is ALWAYS the human PO's.** No skill, prompt, or model may emit an autonomous "OLS is / is not at PMF" conclusion from this rubric. The LLM may only (a) check the deterministic *mechanical-gate* signals and (b) surface *advisory* questions sourced from the frameworks for a human to answer.
- The rubric makes that human audit **systematic and sourced** — exactly as the Sean-Ellis / Kano instruments structure a human survey rather than replacing judgement. It does not, and must not, automate the verdict.
- Its future verification skill is therefore **out of `/autofix`** (the judgment tier can never reach zero findings — the `ux-sweep` precedent), and its judgment-tier findings are filed as `enhancement` / `advisory`, never auto-fixed.

## Context

- **The rubric→skill family has a hole.** OLS has a static craft-quality oracle ([AgDR-0154](../AgDR-0154-clean-code-principles-and-refactoring-discipline.md) — `craft-sweep`) and a live UX-maturity oracle ([AgDR-0226](../AgDR-0226-ux-maturity-verification-skill.md) — `ux-sweep`). Both answer *"is the artefact well-made?"*. Neither answers *"does the product serve a real customer need its segment will pay for?"* — the need-fit / market-fit question. This AgDR records the **rubric** (the sourced criteria oracle); the verification skill that reads it is a downstream artefact (the AgDR-0226 precedent: the rubric is the decision, the skill is the consequence).
- **The pattern is already paved — only the content is local (Gate B split).** The *shape* — a sourced rubric read at runtime + a two-tier (mechanical→gate / judgment→advise-only) verification skill — is fully decided upstream: [AgDR-0222](../AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (breadth × depth × effectiveness; deterministic-or-metamorphic oracle; *the LLM is never the oracle*, it may only generate inputs or triage), [AgDR-0226](../AgDR-0226-ux-maturity-verification-skill.md) (the two-tier-rubric-on-a-surface transposition), [AgDR-0199](../AgDR-0199-pentest-as-dynamic-adversarial-verification.md) (LLM-never-the-oracle; strategic/business-logic judgment stays manual). This AgDR does **not** re-decide that pattern. What is OLS-specific — *which* segments, *which* jobs-to-be-done, *which* funnel needs, *which* regulated-lab data-integrity needs — is business-domain and goes LOCAL (mirroring [AgDR-0216](../AgDR-0216-freemium-feature-gating-policy.md) generic ⟂ [LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) instance). The skill-against-rubric pattern is the implicit paved kernel; this file is the OLS mapping (its H1 cites *applies AgDR-0222 / AgDR-0226*).
- **It sits exactly on AgDR-0226's layer-3 boundary, and respects it.** AgDR-0226 §Scope-boundary splits "UX" into (1) functional → `browser-test`; (2) quality-of-experience → `ux-sweep`; (3) *strategic / user-need fit* → human user research, declared **inautomatisable** because AgDR-0199 forbids an LLM adjudicating it. This rubric addresses layer 3 **without violating that ban**: it is a *checklist for a human-run audit* and an *advisory grounder*, never an autonomous LLM PMF verdict. The strategic verdict (is OLS at PMF? which job is mis-served?) stays human; the rubric only makes that human audit *systematic and sourced*, exactly as the Kano/Sean-Ellis instruments do (they structure a human survey, they do not replace judgement).
- **OLS segment + need context comes from existing executed LOCALs.** The **customer segments** (FR-academic researchers, accessible-LIMS labs, SMEs — not regulated pharma) and the **freemium funnel needs** (zero-friction browse/share = free acquisition; produce/team/extract = PRO) are fixed by [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md). The **regulated-lab need** (ISO 17025 review, ISO 9001 SOP, FDA-OOS, audit-trail toward 21 CFR Part 11 — but *academic/SME-grade, not pharma-grade*) is fixed by [AgDR-LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md). Identity≠access ([LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md)) means a need-fit criterion must treat a student as a plain free user (no per-student verification). The rubric audits conformance to the needs these AgDRs imply; it does not re-open them.
- **Why four axes.** The customer-needs question is not one metric. PMF measures *whether enough users would mourn the loss* (Sean Ellis 40% test). JTBD measures *whether the product is hired for the right job* (Christensen). Kano measures *whether must-be needs are met before delight is chased* (a product that nails attractive features but fails a must-be is dissatisfying regardless). The regulated axis measures *whether the LIMS data-integrity needs that distinguish OLS from a generic study app are actually met* (ALCOA+ / ISO 17025). One axis alone is a false oracle; together they are the conformance rubric.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — LOCAL four-axis (PMF / JTBD / Kano / regulated-needs) two-tier conformance rubric, sourced, read at runtime by a future skill (chosen)** | Completes the rubric→skill family (sibling of AgDR-0154 / AgDR-0226); reuses the paved two-tier oracle pattern verbatim (AgDR-0222); content is genuinely OLS-domain so correctly LOCAL; respects the AgDR-0226 layer-3 / AgDR-0199 LLM-never-oracle boundary by being advisory-for-a-human-audit; segments + needs already fixed by LOCAL-0028/0010 so no re-litigation | one more rubric to maintain; the judgment tier has no ground-truth oracle (accepted per AgDR-0222's "document why none applies") |
| B — Put the rubric content in the paved road (spr) | one rubric for any consumer | **wrong scope** — the criteria (FR-academic segment, BacDive vitrine, LIMS data-integrity needs) are OLS-business-domain, not generalisable; would force OLS specifics into the immutable vendored mirror. Only the *pattern* is paved, and it already is (AgDR-0222/0226) |
| C — Extend AgDR-0226's UX rubric with need-fit criteria | one rubric, one skill | **breaks the explicit AgDR-0226 boundary** — its §Scope-boundary forbids layer-3 inside `ux-sweep`; mixes a runtime-UI oracle with a strategic-survey oracle; conflates `enhancement` UX findings with product-strategy findings |
| D — Make the skill emit an autonomous LLM "PMF verdict" | fully automated | **forbidden** — AgDR-0199 + AgDR-0222: the LLM is never the oracle for strategic/business judgement. PMF is adjudicated by human survey data (Sean Ellis), not by an LLM opining. Anti-pattern |
| E — No rubric; rely on ad-hoc founder judgement | zero overhead | unmeasured, non-reproducible; the same gap AgDR-0222 rejects for verifiers ("a green verifier proves nothing") applied to need-fit |

## Decision

Chosen: **Option A** — a LOCAL, four-axis, two-tier, sourced customer-needs / market-fit **conformance rubric**, the sister of the craft (AgDR-0154) and UX (AgDR-0226) rubrics, read at runtime by a future verification skill and never hardcoded in it — because one axis alone is a false oracle: only the four together (would users mourn the loss, is the right job hired, are must-be needs met first, are the data-integrity needs real) answer the need-fit question the craft and UX rubrics leave open. **The rubric is advise-only on the strategic tier: it structures a human-run audit and never returns an autonomous LLM need-fit verdict (AgDR-0226 layer-3 boundary; AgDR-0199 / AgDR-0222 LLM-never-the-oracle).**

### 1. Structure — four axes, each a sourced criteria block

| Axis | Question it answers | Source of the criteria |
|---|---|---|
| **PMF** | Would enough of each OLS segment be *very disappointed* to lose the product? | Sean Ellis 40% test — "How would you feel if you could no longer use [OLS]?", ≥40% *very disappointed* = PMF signal, per-segment |
| **JTBD** | Is OLS *hired* for the right job by each segment, or mis-positioned? | Christensen Jobs-to-be-Done — segment by job-to-be-done, not demographic; the "what does the user hire OLS to get done" articulation per segment |
| **Kano** | Are the **must-be** needs met *before* delight features are chased? | Kano model — must-be / one-dimensional / attractive; a must-be miss dominates satisfaction regardless of attractive strengths |
| **Regulated-needs** | Are the LIMS data-integrity needs that distinguish OLS from a generic study app actually met (at academic/SME grade)? | ALCOA+ data integrity + ISO 17025 / ISO 9001 / FDA-OOS (the LOCAL-0010 stack), audience-bounded to academic/SME — *not* pharma 21 CFR Part 11 e-signature grade |

### 2. Two-tier oracle per axis (inherits AgDR-0222 verbatim; LLM never the oracle — AgDR-0199)

- **Mechanical → gate** (a deterministic check decides, no LLM judgement): a quantitative threshold or presence check. Examples — *PMF*: the Sean-Ellis survey instrument exists and is wired to the segment cohort (presence + ≥40% threshold computed from real responses, not estimated); *Regulated-needs*: every quality record is **Attributable** (who+when captured), **Contemporaneous** (timestamp at action, via the AgDR-0136 audit trail), **Original** retained — each is a deterministic data-shape probe over the schema, mappable to a fitness function.
- **Judgment → advise-only** (an LLM/human grounder cites the framework principle; **never auto-fixed, never an autonomous verdict**): *JTBD* — does the positioning copy articulate the hired-job for the segment, or does it describe features? *Kano* — is a must-be (e.g. "my data is not lost", "I can trust the catalogue") unmet while effort goes to attractive features? *PMF qualitative* — the "who benefits most / why / how to improve" follow-ups. These produce advisory findings for the human PO to adjudicate; the rubric supplies the question and the source, the human supplies the verdict.

### 3. Boundary contract (the load-bearing constraint)

- The rubric **stops at AgDR-0226 layer 3** as *structured human audit input*, never as an LLM PMF verdict (AgDR-0199 / AgDR-0222 "LLM never the oracle"). Where ground-truth survey data does not exist, the criterion documents "no oracle applies — human survey required" (AgDR-0222 permits this explicitly).
- The rubric is **audience-bounded** by LOCAL-0010: the regulated axis demands ISO-17025/ISO-9001/FDA-OOS-*aligned* needs at **academic/SME grade**, and must NOT flag the absence of pharma-grade 21 CFR Part 11 e-signatures as a need-fit miss (that is LOCAL-0010 trip-wire (b), not a current segment need).
- The rubric is **segment-bounded** by LOCAL-0028 / LOCAL-0001: it audits FR-academic + accessible-LIMS + SME needs and the freemium-funnel needs (free = browse/share/organise; PRO = produce/team/extract); it treats students as plain free users (no per-student verification need).

### 4. Delivery

The criteria live in a runtime-read checklist fragment (the AgDR-0154 / AgDR-0226 `fragments/checklists/*` precedent), e.g. `fragments/checklists/customer-needs-conformance-rubric.md`, **not** hardcoded in any skill. A future verification skill (the sister of `craft-sweep` / `ux-sweep`) reads it and files findings through `paved-road-issue-from-finding` (mechanical → gate/`bug`; judgment → `enhancement`/`advisory`, never auto-fixed). This AgDR decides the **rubric**; the skill is a downstream consequence, not part of any `/autofix` zero-findings loop (the judgment tier is advisory, exactly as `ux-sweep` is out of `/autofix`).

### 5. Boring choice (0 innovation tokens)

Sean Ellis (2009), Christensen JTBD (2000s), Kano (1984), ALCOA+/ISO 17025 (25+-year standards) are all decades-adopted. OLS borrows the instruments wholesale; the only OLS-specific synthesis is *which segments/jobs/needs* — which is business-domain content and triggers PO validation.

## Consequences

- **New rubric fragment** `fragments/checklists/customer-needs-conformance-rubric.md` (managed, runtime-read) holding the four axes; the criteria are read at runtime, never hardcoded (AgDR-0154/0226 precedent).
- **A future verification skill** (sister of `craft-sweep`/`ux-sweep`) is now scoped by this rubric; it is standalone, advisory on the judgment tier, and **out of `/autofix`** (the judgment tier can never reach zero findings — the `ux-sweep` precedent).
- **Boundary discipline is the maintenance burden**: the skill must never emit an autonomous LLM PMF verdict (AgDR-0199); where survey data is absent it reports "human survey required"; it must not flag pharma-grade gaps the segment does not buy (LOCAL-0010 audience bound).
- **Trip-wires:** (a) *real user telemetry arrives* — the PMF axis flips from "instrument-present" to "≥40% measured" as a gate (today, pre-users, the gate is only that the instrument is wired — cf. LOCAL-0028 funnel-telemetry trip-wire); (b) *proprietary data ships* — a new Kano must-be ("the curated data is trustworthy") activates; (c) *regulated-pharma adoption* — the regulated axis raises to 21 CFR Part 11 e-signature grade (LOCAL-0010 trip-wire b).
- **Cross-references:** [AgDR-0154](../AgDR-0154-clean-code-principles-and-refactoring-discipline.md) (craft-rubric sibling), [AgDR-0226](../AgDR-0226-ux-maturity-verification-skill.md) (UX-rubric sibling + layer-3 boundary), [AgDR-0222](../AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (two-tier oracle), [AgDR-0199](../AgDR-0199-pentest-as-dynamic-adversarial-verification.md) (LLM-never-the-oracle), [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) (segments + funnel), [AgDR-LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) (regulated needs), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (the LOCAL net-new mechanism).

## Baseline & Deviations

**Baseline:** [Sean Ellis — Product-Market Fit Survey (the 40% test)](https://learningloop.io/plays/product-market-fit-survey) + [Christensen — Jobs-to-be-Done / Milkshake (HBS Working Knowledge)](https://www.library.hbs.edu/working-knowledge/clay-christensens-milkshake-marketing) + [Kano model — empirical research (NIH/NCBI)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5584930/) + [ALCOA+ data integrity (FDA 2018 Q&A / 21 CFR Part 11, Beckman)](https://www.beckman.com/resources/industry-standards/alcoa) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://www.library.hbs.edu/working-knowledge/clay-christensens-milkshake-marketing
**SourceTier:** peer-reviewed (PMF/JTBD/Kano) + vendor-docs/standards-body (ALCOA+/ISO 17025 via LOCAL-0010)
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| PMF 40% gate | Sean Ellis: ≥40% "very disappointed" on a live user cohort = PMF | Today (zero users, LOCAL-0028) the gate is only "the survey instrument is wired to the segment cohort"; the ≥40% numeric gate activates at trip-wire (a) when telemetry exists | Pre-users the live metric is uncomputable; gating on instrument-presence keeps the rubric honest without fabricating a score (AgDR-0222: document why no ground-truth oracle applies yet) |
| Kano survey | Kano: full functional/dysfunctional questionnaire to classify each feature | OLS uses the must-be/one-dimensional/attractive *taxonomy* as an advisory checklist; the full dual-question survey is a future human exercise | The taxonomy is the durable oracle (must-be-first ordering); running the full survey is human research (AgDR-0226 layer-3), not an LLM task |
| ALCOA+ / 21 CFR Part 11 | Pharma data integrity demands full ALCOA+ incl. Part 11 e-signatures | OLS audits ALCOA+ at **academic/SME grade** via the LOCAL-0010 stack + AgDR-0136 audit trail; e-signature grade is trip-wire only | LOCAL-0010 fixes the audience as academic labs + SMEs, not regulated pharma; demanding Part 11 would flag a non-need as a miss |
| JTBD verdict | Christensen: ethnographic research yields the hired-job | The rubric supplies the per-segment hired-job *question*; the verdict is the human PO's, never an LLM's | AgDR-0199 / AgDR-0222: LLM never the strategic oracle; the rubric structures the human judgement, it does not replace it |

## Artifacts

- This AgDR
- [Sean Ellis — Product-Market Fit Survey, the 40% test (LearningLoop)](https://learningloop.io/plays/product-market-fit-survey) — independent-press — the PMF axis (≥40% *very disappointed*)
- [Sean Ellis Test — 40% rule guide (Koji)](https://www.koji.so/docs/sean-ellis-test-product-market-fit) — independent-press — corroborating PMF question + threshold
- [Christensen — Milkshake Marketing / Jobs-to-be-Done (HBS Working Knowledge)](https://www.library.hbs.edu/working-knowledge/clay-christensens-milkshake-marketing) — peer-reviewed — the JTBD axis ("hire a product for a job"; segment by job not demographic)
- [Kano model — empirical research on customer satisfaction (NIH/NCBI PMC5584930)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5584930/) — peer-reviewed — the Kano axis (must-be / one-dimensional / attractive; must-be-miss dominates satisfaction)
- [ALCOA & ALCOA+ — FDA 2018 Data Integrity Q&A + 21 CFR Part 11 (Beckman industry-standards)](https://www.beckman.com/resources/industry-standards/alcoa) — vendor-docs — the regulated-needs axis (data-integrity attributes)
- Related AgDRs: [AgDR-0154](../AgDR-0154-clean-code-principles-and-refactoring-discipline.md) (craft rubric, sibling) · [AgDR-0226](../AgDR-0226-ux-maturity-verification-skill.md) (UX rubric, sibling + layer-3 boundary) · [AgDR-0222](../AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (two-tier oracle) · [AgDR-0199](../AgDR-0199-pentest-as-dynamic-adversarial-verification.md) (LLM-never-the-oracle) · [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) (segments + funnel needs) · [AgDR-LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) (regulated needs)