---
name: needs-sweep
description: Live customer-needs / market-fit conformance sweep of the product, against the sourced AgDR-LOCAL-0041 rubric. Audits whether the product solves the target user's actual job-to-be-done — not whether it works (that's /browser-test) or reads pro-grade (that's /ux-sweep), but whether it is the RIGHT thing: jobs-to-be-done coverage, segment fit, value-metric alignment, must-have vs nice-to-have, adoption friction, differentiation, willingness-to-pay signals. Strategic layer-3 — ADVISE-ONLY, no autonomous pass/fail verdict, human judgment owns the call (AgDR-0226 layer 3 · AgDR-0199). Sister of /ux-sweep, but the customer-needs rubric instead of the UX-maturity one. Criteria are read from the rubric, never hardcoded.
---

# needs-sweep — customer-needs / market-fit against a sourced rubric

Audit whether the product is the **right thing for its customer** — does it cover the target segment's jobs-to-be-done, is the value metric the one the user actually pays for, are the must-haves present and the differentiation real — graded against a **sourced** rubric, never invented criteria. This is the **strategic** layer: not "does it work" (`/browser-test`), not "does it read pro-grade" (`/ux-sweep`), but "is it the **right** flow / feature / fit for the user-need" — the layer AgDR-0226 §scope-boundary names **(3) strategic/research, user-need fit** and AgDR-0199 forbids an LLM from _adjudicating_. So this skill **only ever advises**; the human owns every verdict.

> **Verification-skill** (AgDR-0221 · AgDR-0222): surface=the live product + the codebase that backs it (what the target user/buyer experiences), discovery=the AgDR-LOCAL-0041 customer-needs rubric (`fragments/checklists/customer-needs-market-fit-rubric.md`), oracle=an LLM grounder citing the rubric's named principle for **every** criterion (there is **no** mechanical tier here — fit is inherently judgment; the LLM advises, it is **never** the oracle/judge — AgDR-0199; findings are **triage-gated before the sink** per AgDR-0222 Step 5b — drops factually-wrong claims, verdict stays advise-only), sink → paved-road-issue-from-finding.

## Why this exists, and its one hard boundary

The verification family already covers two of the three UX layers (AgDR-0226 §scope-boundary): `/browser-test` owns **layer 1 — functional** ("is it broken?"), `/ux-sweep` owns **layer 2 — quality-of-experience** ("is it pro-grade?"). **Layer 3 — strategic / user-need fit** ("is it the **right** thing?") had no home. A product can pass `/browser-test` 100% green and `/ux-sweep` clean and still solve the wrong problem, miss the must-have the segment actually buys for, or meter a value the user does not value. That gap is what `needs-sweep` surfaces. The criteria are **not** hardcoded here — they are read from the AgDR-LOCAL-0041 rubric so they stay sourced and evergreen (AgDR-0221 §3–4).

- **Advise-only is structural, not a style choice.** AgDR-0226 §scope-boundary classes layer 3 as _inautomatisable_ and cites AgDR-0199: an LLM may _generate_ and _triage_ candidate gaps, but **product-market fit has no deterministic oracle** — the call is the human's (PO / user research / real telemetry). So this skill has **no mechanical tier, no gate, no pass/fail verdict, and never enters `/autofix`**. Every finding files as advisory. The LLM names a plausible gap and cites the principle; the human decides if it is real.
- **Single hard frontier with its sisters (AgDR-0221 single-responsibility):** `needs-sweep` fires **only where `/browser-test` and `/ux-sweep` would pass**. It never re-flags a break (render/overlay/clip/i18n — `/browser-test`) or a maturity gap (missing states / feedback / latency / error copy — `/ux-sweep`). Those are _execution_ faults; `needs-sweep` only asks whether the well-built, pro-grade thing is the **right** thing. If a sister already owns it, `needs-sweep` stays silent.

## Step 1 — Discover the rubric (source-of-truth, not a list in this file)

Read the criteria from the AgDR-LOCAL-0041 rubric fragment `../../../fragments/checklists/customer-needs-market-fit-rubric.md`. Each row carries: the criterion (e.g. jobs-to-be-done coverage, target-segment fit, value-metric alignment, must-have vs nice-to-have, adoption friction / time-to-value, differentiation, willingness-to-pay signal), its source (the customer-development / JTBD / PLG literature the rubric grounds in), and the **principle to cite** when advising. Every criterion is judgment by construction — there is no mechanical column. If the fragment is absent in the consumer, **stop and report** — the criteria live there, not here (the rule that keeps this skill evergreen, AgDR-0221 §3–4); do **not** improvise criteria from training memory.

## Step 2 — Establish the customer the product claims to serve (the rubric's frame of reference)

A fit judgment is meaningless without the _who_ and the _job_. Derive the intended segment + jobs-to-be-done from the product's own sourced decisions, never from assumption — resolve the product positioning, segment, and business model through `docs/agdr/GOVERNANCE-INDEX.md` and `docs/agdr/local/` (the dual-platform surface, the academic-org model, the freemium two-axis gating + pricing ladder, the access-tiering decisions). Read what the product _says_ it is for; that is the yardstick every criterion is measured against. State the assumed segment + JTBD explicitly in the report so the human can correct the frame.

## Step 3 — Enumerate the surface (reuse the sister discovery invariants)

The surface to sweep is the **user-and-buyer-facing product**: the live routes/flows a target user would traverse (discovered exactly as `/browser-test` step 1 does — router source + module registry, with access-right variants, never a hardcoded list; dev URL resolved at runtime per AgDR-0221 §4) **plus** the feature/capability inventory those flows expose (the module registry + capability manifest), so a _missing_ must-have is visible, not just a present one. Surface = every discovered flow/capability × every applicable rubric criterion, framed against the Step 2 segment + JTBD. Completeness is provable and reported: 0 skips (any skip documented with a reason).

## Step 4 — Apply the oracle per (flow/capability, criterion)

There is **one** tier: an LLM grounder reads the rendered/coded surface against the Step 2 customer frame and the cited rubric principle, and **advises** whether a fit gap plausibly warrants human attention _here_ — e.g. a job-to-be-done the segment has that no flow serves; a value metric that meters something the user does not pay for; a "must-have" table-stakes feature absent; adoption friction that blunts time-to-value; weak/absent differentiation versus the alternative the segment uses today; a willingness-to-pay signal the gating ignores. It cites the principle + a recommendation; **severity is always advisory**. The LLM **generates and triages — it does not adjudicate ground-truth** (AgDR-0199): it can only say "this looks like a gap, a human should confirm with users/telemetry", never "this is/ isn't a fit". Surface candidate gaps _and_ candidate strengths-being-under-leveraged where the rubric asks for it.

## Step 5 — Frontier gate + AgDR cross-check (the anti-noise gates)

- **Frontier gate.** Drop any candidate that is a sister's defect: a break (`/browser-test` — render/overlay/clip/i18n) or a maturity gap (`/ux-sweep` — missing loading/empty/error state, no feedback, latency, hostile copy, weak safeguard, trust cue, pricing-transparency-as-UX). `needs-sweep` only surfaces _strategic-fit_ gaps on surfaces that already work and read pro-grade. A fit finding on a broken or amateur surface is noise; the execution fault is the sister's issue.
- **AgDR cross-check.** Before surfacing ANY finding, resolve the flow/feature through `docs/agdr/GOVERNANCE-INDEX.md` (+ a grep of `docs/agdr/`, `docs/agdr/local/`, `agdr.overrides.yaml`). **Suppress** the finding when a governing AgDR has already made the strategic call the finding would re-litigate — e.g. a segment intentionally out of scope, a feature deliberately deferred on the roadmap, a value metric chosen by a sourced pricing decision (the freemium two-axis gating + three-tier ladder). A settled product decision wins over a generic fit heuristic — never re-litigate it ([AgDR-0182](../../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md)). This is what keeps the sweep advisory-but-rigorous instead of an opinion firehose.

## Step 5b — Adversarial triage before the sink (false-positive gate, [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md))

Every needs-sweep finding is an LLM judgment with **no** oracle (fit is inherently human-adjudicated) — exactly the case AgDR-0222 makes the pre-sink triage **mandatory**. It does **not** turn the skill into a gate (the verdict stays advise-only, AgDR-0199) — it only drops findings that are **factually wrong**, before they reach a human's queue. A fresh-context refuter takes each surviving finding and tries to disprove its **factual premise**: does the product _really_ not serve that job-to-be-done (open the actual flow/capability), or does a flow already cover it? Is the "missing must-have" actually present elsewhere? Did Step 5's AgDR cross-check miss a settled segment/roadmap/pricing decision? Verdict → **CONFIRMED** (the gap is factually real and plausibly matters → file advisory) · **FALSE_POSITIVE** (the premise is wrong — the flow does serve it, the feature exists, or an AgDR settled it → drop, log the reason) · **UNCERTAIN** (the premise can only be settled with real user/telemetry data → file flagged with a stronger "needs-validation" caveat). The human still owns the fit call on every CONFIRMED/UNCERTAIN finding; the triage only removes the factually-false noise. Carry the triage tally into the final report.

## Step 6 — Sink

Per surviving finding, build a finding object and invoke [paved-road-issue-from-finding](../paved-road-issue-from-finding/SKILL.md) with the source tag `[NEEDS-FINDING]`. **Every** CONFIRMED finding (Step 5b) files as `enhancement` labelled `[needs-sweep, enhancement, advisory, market-fit]` — non-blocking, never gated, never auto-fixed (there is no mechanical/gate tier by construction). Each finding carries: the assumed segment + JTBD frame, the affected flow/capability, the cited rubric principle, the plausible gap, and an explicit "human-confirm-with-users/telemetry" caveat (AgDR-0199 — the LLM advised, it did not adjudicate). Dedup by `flow-or-capability` + criterion.

## Effectiveness

The fault-finding measure here is **coverage** — (criteria applied × flows/capabilities swept) with 0 skips — not a mutation score, and explicitly **not** a fit verdict: AgDR-0222 permits a documented "no ground-truth oracle applies on this surface", and that is exactly the case here — product-market fit is adjudicated by humans against real users/telemetry, never by this skill. Report the coverage grid + the assumed customer frame in the final summary.

## Final report

```
PRODUCT URL       : <resolved at runtime>
CUSTOMER FRAME    : <assumed segment + JTBD, derived from sourced AgDRs — stated for human correction>
RUBRIC            : AgDR-LOCAL-0041 (N judgment criteria, read from the fragment — no mechanical tier)
FLOWS/CAPS SWEPT  : K  (0 skipped)
DEFERRED          : N candidates handed to /browser-test or /ux-sweep (execution fault, not fit)
SUPPRESSED        : N findings inside a settled product decision (cited AgDR)
FINDINGS          : M judgment (advisory — all of them, by construction)
TRIAGE (Step 5b)  : M confirmed, M false-positive (factually wrong, dropped), M uncertain (needs user/telemetry)
ISSUES CREATED    : N (confirmed only, via paved-road-issue-from-finding)
VERDICT           : NONE — advise-only; human owns the fit call (AgDR-0226 layer 3 · AgDR-0199)
```

## References

- Rubric / criteria source: **AgDR-LOCAL-0041** + its checklist fragment `fragments/checklists/customer-needs-market-fit-rubric.md` (grounded in the customer-development / jobs-to-be-done / PLG value-metric literature)
- Method: [AgDR-0221](../../../docs/agdr/AgDR-0221-skill-command-authoring-discipline.md) (authoring), [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (fault-discovery / oracle), [AgDR-0199](../../../docs/agdr/AgDR-0199-pentest-as-dynamic-adversarial-verification.md) (LLM-never-the-oracle), [AgDR-0182](../../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (AgDR cross-check suppression)
- Scope boundary: [AgDR-0226](../../../docs/agdr/AgDR-0226-ux-maturity-verification-skill.md) §scope-boundary — this skill owns **layer 3 (strategic / user-need fit)**, the layer that decision names inautomatisable and reserves for human research; `/ux-sweep` owns layer 2, `/browser-test` owns layer 1.
- Relationship: the strategic-fit sister of [`/ux-sweep`](../ux-sweep/SKILL.md) (right-thing oracle vs pro-grade oracle), the same relationship `/ux-sweep` has to [`/browser-test`](../browser-test/SKILL.md) on the layer below. Standalone; unlike the gate skills it never enters the `/autofix` fix-loop — its entire output is advisory by construction (no mechanical tier exists).
