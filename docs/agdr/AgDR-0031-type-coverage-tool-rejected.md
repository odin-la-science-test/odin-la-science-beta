---
id: AgDR-0031
timestamp: 2026-05-09T18:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: meta-policy
user_validated_date: 2026-05-09
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/type-coverage-tool-rejected.md
---

# `type-coverage` (plantain-00) tool REJECTED on the paved road — `typescript-eslint` `no-unsafe-*` family + TypeScript strict already cover ~80-90% of the metric, KPI dashboard not worth the token

> In the context of a TypeScript strict paved-road where typescript-eslint already enforces no-any/no-unsafe rules at lint time, facing the choice of whether to add type-coverage as a redundant metric, I decided to REJECT type-coverage on the paved road, to achieve focus on actionable lint rules vs vanity coverage percentages, accepting no aggregate type-coverage metric.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **REJECT type-coverage on paved road v1** (this decision) | 0 tokens; cohesive with `no-unsafe-*` enforcement (AgDR-0025); avoids 19-month-stale tool dependency; future re-debate avoided via explicit rejection AgDR | Loses single KPI dashboard %; loses ratchet floor mechanism; loses ~10-20% edge-case coverage |
| Adopt `type-coverage` (plantain-00) | Single KPI %; ratchet floor (`--at-least`); detects edge-case cast laundering | Last code push Oct 2024 (~19 months stale); ~80-90% duplicate of `no-unsafe-*` family; +1 boundary token for marginal value |
| Adopt `typescript-coverage-report` (alexcanessa) | HTML artifacts | Same engine + same critique + adds artifact-publishing need that doesn't exist |
| Do nothing — implicit silence | Zero overhead | Question re-debated periodically without new info; new contributors / AI agents may re-introduce the tool |

## Decision

**REJECT** `type-coverage` and its derivatives on the paved road v1, **because** the AgDR-0025 Type safety strictness baseline makes the full `typescript-eslint` `no-unsafe-*` family + `no-explicit-any` MANDATORY at ESLint-rule level, covering ~80-90% of what `type-coverage --strict` measures at source-failure granularity (binary fail-CI on violation, better than a percentage dashboard for actual prevention); the residual ~10-20% gap (single KPI %, ratchet floor mechanism, edge-case `unknown` cast-laundering detection) is not load-bearing at paved-road-v1 maturity and does not justify a new tool boundary plus the 19-month-stale maintenance signal of `type-coverage`. The **AgDR-0025 Type safety strictness baseline** is the source-of-truth for type-safety enforcement that `type-coverage` would otherwise marginally augment.

This AgDR is **a documented rejection**, not a tool adoption — its value is preventing silent re-debate (per memory note "Methodology AgDRs for fast-changing landscapes — documented rejection > silence").

## Consequences

### Cohesion with AgDR-0025

AgDR-0025 (ESLint) makes the following type-safety rules MANDATORY:

- `@typescript-eslint/no-explicit-any: 'error'`
- `@typescript-eslint/no-unsafe-assignment: 'error'`
- `@typescript-eslint/no-unsafe-argument: 'error'`
- `@typescript-eslint/no-unsafe-call: 'error'`
- `@typescript-eslint/no-unsafe-member-access: 'error'`
- `@typescript-eslint/no-unsafe-return: 'error'`
- `@typescript-eslint/no-unsafe-enum-comparison: 'error'`
- `@typescript-eslint/consistent-type-assertions: ['error', {...}]`

This bundle is what neutralises the `type-coverage` value proposition. Without this bundle, the rejection in this AgDR would be wrong. The two AgDRs are a paired decision.

### Trip wires (reopen criteria)

- **Team scales past ~10 devs** and a single type-coverage % dashboard becomes a load-bearing management/leadership metric for tech-debt visibility.
- **`no-unsafe-*` rules prove insufficient in practice** — recurring escape via third-party `any` leaks, `unknown` cast laundering, or `as any` patterns that ship bugs despite ESLint enforcement.
- **`type-coverage` re-activates** with a fresh maintainer (e.g., archived → forked-and-revived) OR a successor tool emerges with strong maintenance signal AND covers a verified gap.
- **SOC 2 / ISO 27001 auditor** explicitly requires a code-quality KPI artifact in a percentage format that ESLint counts cannot produce.

### Tier-4 fitness function (per AgDR-0156)

This AgDR documents a process-level decision (rejection rationale), not a Tier-1/2/3 mechanical verifier. The mechanical verification of the underlying type-safety property is delegated to AgDR-0025 (Tier-2, ESLint rules that fail CI on violation).

### Token budget

McKinley innovation tokens spent: **0**. This AgDR is a documented rejection — no tool adopted, no boundary added. The AgDR-0025 that backstops it stays inside the `typescript-eslint` plugin already committed via AgDR-0025 itself.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Documented rejection AgDR — no tool adopted, therefore no upstream vendor baseline to align with. The rejected candidates (`type-coverage`, `typescript-coverage-report`) have their own vendor docs but we are not configuring them; the underlying type-safety property is verified by the AgDR-0025 via `typescript-eslint` rules (whose baseline alignment is documented in AgDR-0025 itself). Recording `N/A` here is the paved-road audit signal that the absence of a baseline is a conscious choice (no tool, no config) and not an oversight.

## Artifacts

- AgDR-0025 "Type safety strictness (2026-05-09)" — the source-of-truth that backstops this rejection
- This AgDR — durable record of the rejection rationale and reopen criteria
- No new tool, no new config file, no new CI step

External sources:

- [`type-coverage` GitHub (plantain-00, evaluated and rejected)](https://github.com/plantain-00/type-coverage)
- [`typescript-coverage-report` GitHub (alexcanessa, evaluated and rejected)](https://github.com/alexcanessa/typescript-coverage-report)
- [`typescript-eslint` `no-unsafe-*` rules documentation (the alternative source-of-truth)](https://typescript-eslint.io/rules/?=xtypeInformation-typeChecking)
- [`@typescript-eslint/no-explicit-any` rule docs](https://typescript-eslint.io/rules/no-explicit-any/)
- [`@typescript-eslint/no-unsafe-assignment` rule docs](https://typescript-eslint.io/rules/no-unsafe-assignment/)
- [TypeScript Handbook — strict mode (the prerequisite layer)](https://www.typescriptlang.org/tsconfig#strict)
- [Dan McKinley — Choose Boring Technology (innovation tokens, framework for this rejection)](https://boringtechnology.club/)
