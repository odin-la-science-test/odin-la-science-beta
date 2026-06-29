<!-- Source: AgDR-0154 -->

# Clean-code / craft-quality rubric (AgDR-0154)

The craft criteria below are the **source-of-truth** consumed by (a) human PR review ([AgDR-0155](../../docs/agdr/AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md)) and (b) the `craft-sweep` verification skill (whole-repo). Each criterion cites its catalogue and declares whether a **deterministic detector** exists (→ _mechanical_: CI-gateable, flows into `full-audit` Tier-2, eligible for the `autofix` fix-loop) or it is **judgment** (→ _detect + advise only_: auto-collapsing it manufactures the wrong abstraction — Sandi Metz / AHA — so it stays **out** of the autonomous fix-loop). A finding is **suppressed** when a governing AgDR has already traded the criterion away ([AgDR-0182](../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) cross-check; e.g. [AgDR-0067](../../docs/agdr/AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) accepts duplication across small modules).

## PR-review item (per-commit, AgDR-0155)

- [ ] Confirm Sandi Metz Rules respected (class ≤100 LOC, method ≤5 LOC, ≤4 params) or exceeded only with a `// SandiMetz: <reason>` inline comment. Reject DRY extractions made on only 1-2 occurrences (Rule of Three — wait for the 3rd; prefer duplication over the wrong abstraction). Refactoring commits must be separated from feature commits (Tidy First) and use Fowler vocabulary in their title (`Extract Method`, `Move Function`, `Replace Conditional with Polymorphism`, etc.).

## Craft criteria (rubric — surface-agnostic, one row per criterion)

### Mechanical — a deterministic detector decides (CI-gate / Tier-2 / autofix-eligible)

| Criterion                                                            | Catalogue source                            | Detector (pinned)                                                                                                            |
| -------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Duplicated code (token clones)                                       | Fowler "Duplicate Code" (Dispensables); DRY | jscpd (AgDR-0029) + eslint-plugin-sonarjs (AgDR-0027)                                                                        |
| Magic values / hardcoded unnamed literals                            | "magic number" anti-pattern                 | ESLint `no-magic-numbers` / `@typescript-eslint/no-magic-numbers` (AgDR-0025)                                                |
| Dead / over-built code (unused files, exports, deps, unreachable)    | Fowler "Dead Code" (Dispensables)           | knip (AgDR-0032) + `no-unused-vars` / `noUnusedLocals`                                                                       |
| Excessive complexity (long method/class, long param list, cognitive) | Fowler "Bloaters"; Sandi Metz Rules         | ESLint `complexity`/`max-lines`/`max-lines-per-function`/`max-params` (AgDR-0025) + sonarjs Cognitive Complexity (AgDR-0027) |
| Rule-of-Three COUNT (N≥3 near-identical fragments exist)             | Rule of Three (Fowler/Roberts)              | jscpd N-count threshold (AgDR-0029)                                                                                          |

> The detector flags the **surface indicator**; the _deduplicate / extract_ decision for a flagged clone is the judgment row below (Fowler: a smell "usually corresponds to a deeper problem", not a proven one).

### Judgment — no tool decides (DETECT + ADVISE only; out of the autofix fix-loop)

| Criterion                                                                          | Catalogue source                                                      | Why a linter cannot decide it                                                                                                                                                      |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| True DRY violation (one piece of _knowledge_, >1 authoritative representation)     | DRY — Hunt & Thomas, _The Pragmatic Programmer_                       | DRY is defined over knowledge, not text; copy-paste tools false-positive on coincidental duplication and false-negative on the same knowledge expressed differently                |
| Wrong / premature abstraction (should the duplication _stay_?)                     | Sandi Metz, _The Wrong Abstraction_; Kent C. Dodds, _AHA Programming_ | depends on whether cases diverge under future requirements; the dangerous case leaves **no** duplication for any detector to find — auto-fixing manufactures the wrong abstraction |
| Excessive coupling / insufficiently-generic abstraction                            | Connascence (Strength/Degree/Locality, connascence.io); SOLID OCP+DIP | coupling quality and "should this be generic" are design judgments; dynamic connascence (execution/timing/value/identity) is unprovable statically                                 |
| SOLID conformance (SRP / OCP / LSP / ISP / DIP)                                    | SOLID (Robert C. Martin)                                              | "one reason to change" / "open-closed" / "depend on abstractions" need domain + change-axis intent; only correlated proxies (god-class, fan-in/out, layering) are mechanical       |
| Rule-of-Three EXTRACT verdict (are the ≥3 fragments the same concept?)             | Rule of Three; Metz Wrong Abstraction                                 | once the COUNT fires mechanically, deciding genuine-vs-incidental sameness and extraction-vs-wrong-abstraction is human/LLM judgment                                               |
| Smell-to-problem adjudication (does this flagged indicator warrant action _here_?) | Fowler, _CodeSmell_                                                   | a smell is "a surface indication that usually corresponds to a deeper problem… smells don't always indicate a problem. You have to look deeper."                                   |

Catalogue citations (full sources in AgDR-0154 §Artifacts): [Fowler — CodeSmell](https://martinfowler.com/bliki/CodeSmell.html) + Refactoring catalogue; [DRY (Pragmatic Programmer)](https://en.wikipedia.org/wiki/Don%27t_repeat_yourself); [Sandi Metz — The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction); [Kent C. Dodds — AHA](https://kentcdodds.com/blog/aha-programming); [Rule of Three](<https://en.wikipedia.org/wiki/Rule_of_three_(computer_programming)>); [connascence.io](https://connascence.io/); [SOLID](https://en.wikipedia.org/wiki/SOLID). All fetched + verified 2026-06-05.
