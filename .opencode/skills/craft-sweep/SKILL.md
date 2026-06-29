---
name: craft-sweep
description: Whole-repo craft-quality sweep against the sourced AgDR-0154 rubric. Detects non-DRY duplication, hardcoded values, dead code, excessive complexity (mechanical → gate) plus wrong/premature abstraction, excessive coupling, SOLID drift (judgment → advise-only). Sister of /full-audit but the craft rubric instead of the AgDR corpus; criteria are read from the rubric, never hardcoded. Use to drive down craft debt across the whole codebase.
---

# craft-sweep — whole-repo craft quality against a sourced rubric

Detect lack-of-craft across the entire codebase — duplication, hardcoded values, dead code, complexity, wrong abstraction, coupling, SOLID drift — graded against a **sourced** rubric, never invented criteria. Static analysis only; runtime belongs to `/api-test` + `/browser-test`.

> **Verification-skill** (AgDR-0221 · AgDR-0222): surface=whole-repo static code, discovery=the AgDR-0154 craft rubric (`fragments/checklists/clean-code-principles-and-refactoring-discipline.md`), oracle=the pinned mechanical detector where the criterion has one / an LLM grounder citing the catalogue principle where it does not (the LLM advises, it is **never** the oracle — AgDR-0199; judgment-tier findings are **triage-gated before the sink** per AgDR-0222 Step 4b — mechanical tier exempt), sink → ledger (N, AgDR-0228) + paved-road-issue-from-finding.

## Why this exists, and its two hard boundaries

`/full-audit` checks conformance to the **AgDR corpus**; `craft-sweep` checks **craft quality** against the AgDR-0154 catalogue (Fowler smells, DRY, Sandi Metz, SOLID, connascence, Rule of Three). The criteria are **not** hardcoded here — they are read from the 0154 rubric so they stay sourced and evergreen (AgDR-0221 §3–4). Two boundaries are grounded, not stylistic:

- **Mechanical criteria** (a deterministic detector exists) are convergent → they gate in CI and are eligible for the `/autofix` fix-loop. They already flow through `/full-audit` Tier-2; this skill reports them per-criterion with the principle attached.
- **Judgment criteria** (no tool can decide) are **detect + advise only** and stay **out** of the `/autofix` fix-loop: auto-collapsing duplication manufactures the _wrong abstraction_, strictly costlier than the duplication removed (Sandi Metz — _The Wrong Abstraction_; Dodds — _AHA_; Rule of Three). The skill emits a finding citing the principle and a recommendation; it never edits code for a judgment criterion.

## Step 1 — Discover the rubric (source-of-truth, not a list in this file)

Read the criteria from the 0154 rubric fragment `../../../fragments/checklists/clean-code-principles-and-refactoring-discipline.md`. Each row carries: the criterion, its catalogue source, and either a **pinned detector** (mechanical) or the _why-not-mechanical_ + the **principle to cite** (judgment). If the fragment is absent in the consumer, stop and report — the criteria live there, not here (the rule that keeps this skill evergreen).

## Step 2 — Enumerate the surface

`git ls-files` per repo (minus `node_modules/`, `.git/`, binaries), grouped by directory → one worker per group, parallel and fresh-context ([AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) #1). Completeness is provable and reported: every tracked source file × every applicable criterion, 0 skips (any skip documented with a reason).

## Step 3 — Apply the oracle per (file, criterion)

- **Mechanical** → run the pinned tool and consume its deterministic output (the tool is the oracle; a flag is a candidate location): jscpd ([AgDR-0029](../../../docs/agdr/AgDR-0029-jscpd-as-cross-file-copy-paste-detector.md)), eslint-plugin-sonarjs ([AgDR-0027](../../../docs/agdr/AgDR-0027-eslint-plugin-sonarjs-adopted-sonarqube-and-paid-quality-saas-rejected.md)), ESLint `no-magic-numbers`/`complexity`/`max-*` ([AgDR-0025](../../../docs/agdr/AgDR-0025-eslint-as-the-linter.md)), knip ([AgDR-0032](../../../docs/agdr/AgDR-0032-knip-as-dead-code-and-unused-deps-detector.md)).
- **Judgment** → an LLM grounder reads the code and the cited catalogue principle and decides whether the smell warrants action _here_ (Fowler: a smell "usually corresponds to a deeper problem… you have to look deeper"). It cites the principle + a recommendation; severity defaults to advisory. The LLM generates/triages, it does **not** adjudicate ground-truth (AgDR-0199).

## Step 4 — AgDR cross-check (suppress decided tradeoffs — the anti-noise gate)

Before surfacing ANY finding, resolve its file path through `docs/agdr/GOVERNANCE-INDEX.md` (+ a grep of `docs/agdr/`, `docs/agdr/local/`, `agdr.overrides.yaml`). **Suppress** the finding when a governing AgDR has explicitly traded the criterion away (e.g. [AgDR-0067](../../../docs/agdr/AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) accepts duplication across small modules; AgDR-0154 Sandi-Metz escape-hatch comments). A settled decision wins over a generic craft heuristic — the skill never re-litigates a decision already made ([AgDR-0182](../../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md)). This is what makes the sweep rigorous, not noisy.

## Step 4b — Adversarial triage of judgment-tier findings (false-positive gate, [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md))

The **mechanical tier** is self-verifying (jscpd / knip / ESLint are deterministic oracles) → **exempt**, file as-is. The **judgment tier** has no oracle — the finding _is_ an LLM grounder's opinion — so per **AgDR-0222** each surviving judgment finding MUST pass an independent fresh-context **refute-stance** triage before the sink (generalising `pentest` axis-D). A fresh refuter opens the cited code, checks the cited catalogue principle genuinely applies _here_ (Fowler: a smell "usually corresponds to a deeper problem… you have to look deeper"), and re-confirms the Step-4 AgDR cross-check was not missed (AgDR-0067 small-module duplication, Sandi-Metz escape-hatch, Rule-of-Three < 3). Verdict → **CONFIRMED** (file as `advisory`/`craft`) · **FALSE_POSITIVE** (drop + log the reason) · **UNCERTAIN** (file flagged). Only CONFIRMED (and flagged UNCERTAIN) judgment findings reach Step 5; carry the triage tally into the final report.

## Step 5 — Sink

Per surviving finding, build a finding object and invoke [paved-road-issue-from-finding](../paved-road-issue-from-finding/SKILL.md). Mechanical findings file as gate/bug; **CONFIRMED judgment findings (Step 4b) file labelled `advisory`/`craft` — non-blocking, never auto-fixed**. Dedup by `file:line` + criterion.

## Effectiveness

The fault-finding measure here is **coverage** — (criteria applied × files swept) with 0 skips — not a mutation score: the mechanical tier is self-verifying (deterministic detectors), and the judgment tier has no ground-truth oracle by design (AgDR-0222 allows a documented "none applies" per surface). Report the coverage grid in the final summary.

## Final report

```
REPOS SWEPT       : <list>
CRITERIA APPLIED  : <N mechanical + M judgment, from the 0154 rubric>
FILES SWEPT       : K  (0 skipped)
SUPPRESSED        : N findings inside an accepted AgDR tradeoff (cited)
FINDINGS          : N mechanical (gate) + M judgment (advisory)
TRIAGE (judgment) : M confirmed, M false-positive (dropped), M uncertain (flagged)
ISSUES CREATED    : N mechanical + M confirmed-judgment (via paved-road-issue-from-finding)
```

## References

- Rubric / criteria source: [AgDR-0154](../../../docs/agdr/AgDR-0154-clean-code-principles-and-refactoring-discipline.md) + its checklist fragment
- Method: [AgDR-0221](../../../docs/agdr/AgDR-0221-skill-command-authoring-discipline.md) (authoring), [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md) (fault-discovery), AgDR-0199 (LLM-never-the-oracle), [AgDR-0182](../../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (cross-check)
- Relationship: complements `/full-audit` (AgDR-corpus conformance) and `/code-review` + `/simplify` (diff-scoped); this is the whole-repo craft surface. The mechanical tier composes into `/autofix`; the judgment tier never does.
