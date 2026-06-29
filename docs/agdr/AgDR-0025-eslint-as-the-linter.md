---
id: AgDR-0025
timestamp: 2026-05-05T15:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/packages/eslint-config/base.js
    sha256: 6fb2c0a6297dc00d43c970aa573c8166d7b9ef3dca7cc522166966aaecf9a717
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-eslint-as-the-linter.sh
---

# ESLint as the linter

> In the context of a React + TypeScript paved-road, I decided ESLint v9 as the linter, to achieve OLS continuity, dominant JS linting, and mandatory a11y enforcement, accepting flat-config migration cost.

## Context

- React 19 + TypeScript stack ([AgDR-0041](AgDR-0041-react-as-frontend-framework.md), [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md)) requires `eslint-plugin-react-hooks` v7 (React Compiler rules stabilized — introduced in v6 September 2025, promoted to the `flat.recommended` preset in v7), `typescript-eslint` type-checked rules, and `eslint-plugin-jsx-a11y` for accessibility enforcement (EAA — European Accessibility Act applies to public-facing SaaS in EU since 2025).
- OLS already runs ESLint v9 flat config with `@eslint/js`, `tseslint`, `eslint-plugin-react-hooks` (preset v7), `eslint-plugin-react-refresh`, `eslint-plugin-i18next`, `eslint-plugin-simple-import-sort`, `eslint-plugin-import`, `eslint-plugin-eslint-comments`, `eslint-config-prettier`, `--max-warnings=0`.
- Two newer Rust-based alternatives exist (Biome, Oxlint) but have real gaps in mid-2026: Biome lacks `jsx-a11y` (no plugin API), implements only 2 of 8 React Hooks v6 rules, and ~75-85% type-aware coverage; Oxlint has 755+ rules and type-aware via `tsgo` but `jsx-a11y` is incomplete and JS plugin loading is alpha (March 2026).
- The paved road is solo-developer, greenfield, no CI cost crisis. ESLint speed (45s/10k files raw) is a non-issue at our scale with `--cache` enabled — measured single-digit seconds in real usage.
- Migration paths from ESLint to Oxlint or Biome exist (`eslint-plugin-oxlint`, `oxlint-migrate`, `biome migrate eslint --write`) and remain non-destructive — choosing ESLint now does not foreclose adopting a faster pre-pass or unified tool later via supersede AgDR.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **ESLint v9 + canonical plugin set** | 50M+ weekly downloads; complete plugin ecosystem (jsx-a11y, react-hooks v7, typescript-eslint, custom rules); OLS continuity; zero migration cost; future-proof via non-destructive supersede | Slower than Rust alternatives (10-25× Biome, 50-100× Oxlint); typescript-eslint maintainer bus factor concern (Josh Goldberg part-time at Sentry); editor lag possible with `codeActionsOnSave` |
| Biome unified (linter + formatter) | One binary, one config, 10-25× faster | Lacks `jsx-a11y` (no plugin API); only 2 of 8 React Hooks v6 rules; ~75-85% type-aware coverage; recent regressions on `useExhaustiveDependencies` (PR #8900, Jan 2026) |
| Oxlint pre-pass + ESLint deep + Prettier (Vercel pattern) | 60% CI gain validated by Vercel; keeps full ESLint depth; Oxlint built-in react-hooks rules | 3 tools; alpha JS plugins for jsx-a11y; premature optimization for a solo-developer paved road with no CI cost crisis |
| Pure Oxlint with JS plugins alpha | 50-100× faster; type-aware via tsgo; 755+ rules | JS plugins still alpha — not production-ready per official Oxlint guidance |

## Decision

Chosen: **ESLint v9 (flat config) with the canonical plugin set**, because (1) **rule coverage is non-negotiable**: a11y enforcement (`jsx-a11y`), React Hooks v7 compiler rules, and full `typescript-eslint` type-aware checking are paved-road requirements that no Rust-based alternative covers fully today; (2) **the speed argument is overdimensioned for our context**: a solo-developer paved road with small-to-medium SaaS codebases sees ESLint runtimes in single-digit seconds with `--cache`, not the 45s headline number from 10k-file benchmarks; (3) **OLS continuity is a real win**: the reference project already runs the canonical ESLint v9 setup, so the paved road validates a working configuration rather than introducing a new variable; (4) **migration to faster tooling stays cheap**: `eslint-plugin-oxlint` and `oxlint-migrate` exist, so adopting Oxlint as a pre-pass later via supersede AgDR is a few hours of work, not a rewrite — picking ESLint now is not a long-term lock-in; (5) **single linter to learn and debug**: layering Oxlint or Biome adds a second tool, a second config, a second cache, and a second editor extension to maintain — friction we accept paying only when CI cost or perceived dev lag actually justifies it.

## Consequences

- All paved-road frontend projects use ESLint v9 with **flat config** (`eslint.config.js`) — no legacy `.eslintrc`.
- Canonical plugin set on each project: `@eslint/js`, `typescript-eslint` (type-checked rules enabled), `eslint-plugin-react-hooks` (`flat.recommended` preset — React Compiler rules are now part of stable `recommended` in v7; `flat['recommended-latest']` remains available for projects that want bleeding-edge experimental compiler rules), `eslint-plugin-react-refresh`, `eslint-plugin-jsx-a11y` (`recommended` minimum), `eslint-plugin-import`, `eslint-plugin-simple-import-sort`, `eslint-config-prettier` (to disable formatting conflicts with [AgDR-0026](AgDR-0026-prettier-as-the-formatter.md)).
- `--max-warnings=0` enforced in CI; `--cache` enabled for local and CI runs (`.eslintcache` gitignored).
- npm scripts: `pnpm lint` runs ESLint over the project; `pnpm lint:fix` adds `--fix`.
- Editor integration: VS Code uses the official ESLint extension. `editor.codeActionsOnSave` is configured per-project (not globally) to avoid the documented `mode: "all"` lag pattern — `source.fixAll.eslint` is the only saved-on action enabled.
- Migration path stays open: if a future paved-road project hits real CI cost or measurable dev lag, the path is to add Oxlint as a pre-pass via `eslint-plugin-oxlint` (one new dependency, no removal of ESLint). That migration would be tracked in a supersede AgDR scoped to that project's needs, not retroactively forced on the whole paved road.
- Bus factor on `typescript-eslint` is acknowledged as a watch-item; if maintainer health degrades materially, the fallback is the same Oxlint or Biome supersede path — no immediate action required.
- **ESLint v10 trip-wire:** v10.0.0 GA'd on 2026-05-15, but adoption stays gated on the plugin ecosystem. `eslint-plugin-import` (2.32.0, peer `^2 … ^9`) and `eslint-plugin-jsx-a11y` (6.10.2, peer `^3 … ^9`) are load-bearing in `base.js`/`react.js` and do not yet declare an ESLint v10 peer; the rest of the set (`@eslint/js`, `typescript-eslint` ≥ 8.57, `eslint-plugin-react-hooks` v7, `eslint-plugin-react-refresh`, `eslint-config-prettier`, `eslint-plugin-simple-import-sort`) already does. Pinning v9 is the "current stable the ecosystem fully supports" choice, not lock-in — revisit the v9→v10 bump once both lagging plugins ship `^10` peers.

### Complexity thresholds

ESLint mechanically enforces **Sandi Metz Rules** + **Cognitive Complexity** boundaries from [AgDR-0154](AgDR-0154-clean-code-principles-and-refactoring-discipline.md). Default thresholds, broken-with-cause requires inline `// eslint-disable-next-line <rule>` + Sandi-Metz-style justification comment:

```ts
// eslint.config.ts (extends canonical plugin set)
{
 rules: {
 // Sandi Metz numeric rules (per AgDR-0154)
 'max-lines-per-function': ['warn', { max: 50, skipBlankLines: true, skipComments: true, IIFEs: true }],
 'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
 'max-params': ['warn', { max: 4 }],
 'max-depth': ['warn', { max: 4 }],
 'max-nested-callbacks': ['warn', { max: 3 }],
 'complexity': ['warn', { max: 10 }], // cyclomatic complexity
 'sonarjs/cognitive-complexity': ['warn', 15], // sonarjs is more accurate (per AgDR-0027)
 'no-console': ['error', { allow: ['warn', 'error'] }], // no console.log in committed code
 },
}
```

**Per-file overrides allowed for legitimate exceptions** (e.g., NestJS controller with many endpoints, complex value-object with 6 fields):

```ts
// apps/api/src/modules/users/users.controller.ts
/* eslint-disable max-lines-per-function -- SandiMetz: NestJS controller groups
 8 REST endpoints; splitting per-route fragments routing semantics. */
```

**Why `warn` not `error` by default**: Tip 5 + AgDR-0154 framing prefers principles over dogma — `warn` surfaces the issue in CI output (visible) without blocking merge for legitimate exceptions; the PR review (per AgDR-0155) is where judgment applies; if a project exhibits chronic violations, escalate to `error` in CI per project-specific override.

**Test files exempt from `max-lines-per-function`**: test setup blocks (`describe`/`beforeEach`) often legitimately exceed; per-glob override:

```ts
{
 files: ['**/*.{test,spec}.{ts,tsx}'],
 rules: { 'max-lines-per-function': 'off' },
}
```

Cross-references: AgDR-0027 (sonarjs duplicate detection complement), AgDR-0154 (Clean code principles + Sandi Metz Rules source), AgDR-0155 (PR review process where judgment applies).

### Type safety strictness

ESLint + `typescript-eslint` mechanically enforce **explicit-`any` and unsafe-cast bans** at the rule level, complementing TypeScript strict mode ([AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md)) which only covers *implicit* `any`. The full `no-unsafe-*` family from `typescript-eslint`'s `recommendedTypeChecked` preset is REQUIRED on the paved road:

```ts
// eslint.config.ts (extends canonical plugin set with type-checked preset)
{
 rules: {
 '@typescript-eslint/no-explicit-any': 'error',
 '@typescript-eslint/no-unsafe-assignment': 'error',
 '@typescript-eslint/no-unsafe-argument': 'error',
 '@typescript-eslint/no-unsafe-call': 'error',
 '@typescript-eslint/no-unsafe-member-access': 'error',
 '@typescript-eslint/no-unsafe-return': 'error',
 '@typescript-eslint/no-unsafe-enum-comparison': 'error',
 '@typescript-eslint/consistent-type-assertions': ['error', {
 assertionStyle: 'as',
 objectLiteralTypeAssertions: 'never',
 }],
 },
}
```

These rules collectively catch:
- Explicit `any` annotations (`no-explicit-any`)
- `as any` and other unsafe cast laundering (`no-unsafe-*` family)
- Unsafe enum comparisons that defeat type narrowing
- Object literal type assertions that bypass excess-property checks

**This bundle is the rationale for rejecting `type-coverage` (plantain-00) on the paved road** — see [AgDR-0031](AgDR-0031-type-coverage-tool-rejected.md). The rules above provide ~80-90% of what `type-coverage --strict` measures, and they fail CI binary-style at the source rather than producing a dashboard percentage. Adding `type-coverage` on top would be largely duplicate enforcement with a nicer-looking KPI; revisit if the team scales past the point where a single percentage dashboard becomes load-bearing.

Cross-references: AgDR-0008 (TypeScript strict), AgDR-0027 (sonarjs complementary), AgDR-0031 (type-coverage rejected with rationale).

## Baseline & Deviations

**Baseline:** [ESLint v9 documentation — Configure ESLint (flat config)](https://eslint.org/docs/latest/use/configure/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260429001219/https://eslint.org/docs/latest/use/configure/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Config format | ESLint v9 makes flat config (`eslint.config.js`) the default; legacy `.eslintrc.*` still loadable | Flat config only, no legacy `.eslintrc` allowed | Removes drift between two config systems; aligned with vendor's v9 stated direction |
| Warnings policy | ESLint defaults treat warnings as non-blocking | `--max-warnings=0` enforced in CI | Warnings tend to accumulate; zero-warning policy keeps the lint baseline honest |
| Caching | `--cache` is opt-in per ESLint CLI docs | `--cache` enabled by default for local + CI runs (`.eslintcache` gitignored) | Hides ESLint's perf gap vs Rust linters at small-medium scale (single-digit seconds typical) |
| Rule set | ESLint ships with no rules enabled by default; `@eslint/js` recommended preset is suggested | Canonical plugin set: `@eslint/js` + `typescript-eslint` type-checked + `eslint-plugin-react-hooks` (`flat.recommended`) + `eslint-plugin-jsx-a11y` + `eslint-plugin-import` + `eslint-plugin-simple-import-sort` + `eslint-config-prettier` last | Paved-road requirements (a11y/EAA, React Hooks v7 compiler rules, type-aware checks) exceed any single preset |
| Complexity & style rules | ESLint provides rules but does not prescribe thresholds | Sandi Metz numeric rules + `sonarjs/cognitive-complexity` 15 + explicit `no-unsafe-*` family (per [AgDR-0154](AgDR-0154-clean-code-principles-and-refactoring-discipline.md) and [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md)) | Mechanical Tier-2 enforcement of paved-road clean-code + type-safety baselines |
| `@typescript-eslint/no-explicit-any` severity | typescript-eslint preset sets it to `warn` by default in `recommendedTypeChecked` | `error` (blocking) | TypeScript strict only catches *implicit* `any`; explicit `any` must be blocking to close the loophole |

## Artifacts

- This AgDR
- ESLint official site: <https://eslint.org>
- ESLint v9 retrospective: <https://eslint.org/blog/2025/05/eslint-v9.0.0-retrospective/>
- typescript-eslint perf docs: <https://typescript-eslint.io/troubleshooting/typed-linting/performance/>
- `eslint-plugin-react-hooks` README (v7 flat presets — `flat.recommended` stable, `flat['recommended-latest']` bleeding edge): <https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/README.md>
- `eslint-plugin-react-hooks` changelog: <https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/CHANGELOG.md>
- OLS reference: OLS (line 225 — frontend `eslint.config.js` plugin set)
- Future migration paths:
 - `eslint-plugin-oxlint`: <https://github.com/oxc-project/eslint-plugin-oxlint>
 - `oxlint-migrate`: <https://oxc.rs/docs/guide/usage/linter.html>
 - Biome migrate: <https://biomejs.dev/guides/migrate-eslint-prettier/>
