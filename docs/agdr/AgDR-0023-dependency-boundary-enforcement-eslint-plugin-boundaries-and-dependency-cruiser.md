---
id: AgDR-0023
timestamp: 2026-05-09T17:30:00Z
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
    config: templates/monorepo-base/package.json
    sha256: a47bdc52ef74f63f1939a81cc7f21b9adbdff382c1af50446e767c40f6714988
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-dependency-boundary-enforcement-eslint-plugin-boundaries-and-dependency-cruiser.sh
---

# Dependency boundary enforcement — `eslint-plugin-boundaries` (ESLint-time) + `dependency-cruiser` (CI repo-wide); Sheriff / `eslint-plugin-import-x` / good-fences / ArchUnitTS rejected; TypeScript Project References deferred to a separate future AgDR

> In the context of a monorepo paved-road needing package-boundary enforcement, where eslint-plugin-boundaries plus dependency-cruiser covers the two enforcement layers, I decided both as the dependency boundary enforcement stack, to achieve lint-time + build-time boundary discipline, accepting two-tool maintenance.

## Options Considered

### ESLint-time scope (per-file IDE feedback)

| Option | Pros | Cons |
|--------|------|------|
| **`eslint-plugin-boundaries`** (javierbrea, MIT) | ~150-170k wk DL; flat-config native; element-type model + allow/disallow matrix + entry-point public API; expresses both inter-package AND intra-package (scenes) rules; 0 tokens | Steeper config than `no-restricted-imports` |
| `@softarc/sheriff` (MIT) | Newer; sheriff.config.ts + ESLint plugin; barrel/public-API ergonomics | ~4× lower downloads; smaller community; ergonomic gain marginal vs `entry-point` |
| `eslint-plugin-import` / `import-x` + `no-restricted-imports` | Mainstream, massive downloads | No element-type abstraction → verbose `overrides` explosion past ~6 scenes |
| `good-fences` | Once popular | Unmaintained since 2023; Rust port low-activity |
| `@nx/enforce-module-boundaries` | First-party Nx | Nx rejected as task runner per AgDR-0022 |

### CI repo-wide scope (cycle / orphan / graph)

| Option | Pros | Cons |
|--------|------|------|
| **`dependency-cruiser`** (sverweij, MIT) | ~1.5M wk DL; ~6.6k stars; cycle+orphan detection; pnpm `combinedDependencies`; Graphviz/Mermaid graph output (AgDR-0147 docs); active maintenance | Steeper learning curve than boundaries |
| ArchUnitTS / ts-arch | Code-as-tests model | Niche; dormant in `ts-arch`/`ts-arch-unit` lines |
| `eslint-plugin-dependency-cruiser` bridge | Single ESLint pass | Slow per public reports — defeats purpose |
| Do nothing — rely on PR review | Zero infra | Fails AgDR-0156 fitness-functions verifier-coverage |

### Type-system layer (out of scope here)

| Option | Pros | Cons |
|--------|------|------|
| TypeScript Project References (`tsconfig.json` `references`) | Typecheck-time package-granularity boundary | Complementary, not competing; doesn't express scenes isolation or barrel-API; **deferred to separate future AgDR** |

## Decision

Adopt **a two-tool complementary stack** (pattern aligned with AgDR-0117 VRT and AgDR-0118 a11y), **because** boundary enforcement in 2026 TS monorepos splits cleanly into two non-overlapping scopes — `eslint-plugin-boundaries` provides ESLint-time / IDE feedback / per-file element-type rules (scenes / ui-primitives / shared / modules), while `dependency-cruiser` provides CI repo-wide cycle / orphan / Mermaid graph generation — and the industry-consensus literature (PkgPulse, hsb.horse, Stefanos Lignos, Nx blog) treats them as a complementary pair, with the bridge `eslint-plugin-dependency-cruiser` reported slow enough that parallel use beats integration:

### Layer 1 — ESLint-time per-file (`eslint-plugin-boundaries`)

Lives inside the existing AgDR-0025 ESLint flat config. Defines element types matching AgDR-0021 + AgDR-0046 + AgDR-0067:

- `app-web` (`apps/web/**`)
- `app-api` (`apps/api/**`)
- `web-scene` (`apps/web/src/scenes/*/**`)
- `web-ui-primitive` (`apps/web/src/components/ui/**`)
- `web-shared` (`apps/web/src/{lib,hooks,types}/**`)
- `api-module` (`apps/api/src/modules/*/**`)
- `pkg-shared-types` (`packages/shared-types/**`)
- (etc.)

Plus an allow/disallow matrix expressing:

- Cross-scene imports forbidden (scenes isolation per AgDR-0046)
- Cross-module imports must go through public API barrel (per AgDR-0067)
- `apps/web` cannot import from `apps/api` and vice-versa (per AgDR-0021)
- Leaf packages cannot import apps

Concrete element-type globs and matrix entries belong in `eslint.config.ts` and are out of scope for this AgDR.

### Layer 2 — CI repo-wide (`dependency-cruiser`)

Single `pnpm exec depcruise` invocation in the Forgejo Actions lint workflow with `.dependency-cruiser.cjs`. Enforces:

- No cyclic dependencies (intra-package or cross-package)
- No orphan modules (unused exports, dead code at module scope)
- Repo-wide package-graph rules (e.g., the package graph must remain a DAG)
- pnpm-aware via `combinedDependencies: true`

Generates a Mermaid dependency graph artifact that **feeds AgDR-0147 architecture documentation** (auto-generated container/component diagrams).

### Tier-2 fitness function (per AgDR-0156)

Both tools run in CI; violations fail the lint job. Verifier-to-AgDR mapping:

- `eslint-plugin-boundaries` mechanically verifies AgDR-0021 (package boundaries) + AgDR-0067 (NestJS module public API) + AgDR-0046 (frontend scenes isolation) at edit-time and CI
- `dependency-cruiser` mechanically verifies AgDR-0021 + acyclicity (a property AgDR-0154 implies via SOLID/dependency-inversion) at CI scope, plus generates artifacts for AgDR-0147

### TypeScript Project References — explicitly deferred

Type-system-layer enforcement (typecheck-time package-granularity boundary via `tsconfig.json` `references`) is **out of scope for this AgDR**. It is complementary, not competing — and is a candidate for a future extension to AgDR-0008 (TypeScript strict) or AgDR-0020 (pnpm workspaces). **Do not bundle that decision here.**

### Trip wires documented

- **Reopen Sheriff** if barrel public-API ergonomics with `eslint-plugin-boundaries` `entry-point` settings prove a material daily DX friction.
- **Reopen ArchUnitTS** if testable architectural assertions (code-as-tests) become valuable beyond what `boundaries` + `dependency-cruiser` already cover (e.g., "no two layers may co-mutate the same store", "all public methods must have tracing decorator").
- **Reopen `good-fences-rs-core`** only if it gains Microsoft-org-level stewardship AND Rust performance becomes a daily DX bottleneck.
- **Reopen `eslint-plugin-import-x` + `no-restricted-imports` as a fallback** if `eslint-plugin-boundaries` maintenance lapses (>6 months no commits) — `import-x` would not match the element-type expressiveness but would cover the most critical bans.
- **TypeScript Project References AgDR** — schedule when monorepo grows past ~10 packages and incremental typecheck performance becomes valuable.

### Token budget

McKinley innovation tokens spent: **0**. Both tools are MIT free-self-host, both already-mainstream in TS monorepos, both layer on top of already-committed AgDR-0025 ESLint flat config and AgDR-0107 Forgejo Actions CI — zero new vendor, zero new ecosystem, zero new license to audit.

## Consequences

### Operational config out of scope

- Concrete element-type definitions and allow/disallow matrix entries in `eslint.config.ts`
- Concrete `.dependency-cruiser.cjs` rule definitions, severity levels, ignore patterns for tests/stories/migrations, and Mermaid output configuration
- IDE integration specifics (VS Code ESLint extension settings)
- Severity levels (warn vs error) per rule

These live in the respective config files and are operational tuning.

### Cohesion with prior AgDRs

| Prior AgDR | How AgDR-0023 verifies it |
|---|---|
| AgDR-0021 (folder structure + package boundaries) | both tools |
| AgDR-0067 (NestJS flat-feature-modules + public API) | `eslint-plugin-boundaries` (intra-package) |
| AgDR-0046 (frontend scenes pattern) | `eslint-plugin-boundaries` (intra-package) |
| AgDR-0147 (architecture documentation, Mermaid) | `dependency-cruiser` Mermaid graph → docs artifact |
| AgDR-0154 (DRY / SOLID / dependency inversion) | `dependency-cruiser` cycle detection |
| AgDR-0156 (fitness functions umbrella) | both tools as Tier-2 verifiers |

## Baseline & Deviations

**Baseline:** [`eslint-plugin-boundaries` documentation (javierbrea)](https://www.jsboundaries.dev/docs/quick-start/) + [`dependency-cruiser` documentation (sverweij)](https://github.com/sverweij/dependency-cruiser) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515095112/https://www.jsboundaries.dev/docs/quick-start/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Two-tool complementary stack:** Industry-consensus references (Stefanos Lignos comparison, hsb.horse TS monorepo best practice 2026) explicitly position `eslint-plugin-boundaries` + `dependency-cruiser` as complementary, not redundant — adopted as documented.
- **Flat-config ESLint integration:** `eslint-plugin-boundaries` documents flat-config usage as the supported modern integration path — adopted in `eslint.config.ts` per AgDR-0025.
- **Element-type model:** boundaries docs prescribe element types + allow/disallow matrix + `entry-point` settings for public-API barrels — used as documented to express scenes / ui-primitives / shared / modules per AgDR-0067 + AgDR-0046.
- **pnpm awareness in `dependency-cruiser`:** docs recommend `combinedDependencies: true` for pnpm workspaces — adopted verbatim.
- **Cycle + orphan detection:** depcruise docs frame both as primary use cases — both enabled.
- **Mermaid graph output:** depcruise documents Mermaid/Graphviz reporter as the supported architecture-doc artifact path — adopted for AgDR-0147 consumption.
- **CI invocation pattern:** depcruise docs recommend running the CLI in CI rather than as an ESLint bridge — adopted (`pnpm exec depcruise` in lint workflow).

## Artifacts

- ESLint flat config: `eslint.config.ts` (extended with `eslint-plugin-boundaries` element types + matrix per AgDR-0025)
- Dependency-cruiser config: `.dependency-cruiser.cjs` at repo root
- CI workflow: `.forgejo/workflows/lint.yml` (extends with `pnpm exec depcruise` step alongside ESLint, jscpd per AgDR-0029, hadolint/actionlint/zizmor per AgDR-0028)
- Architecture-docs artifact: Mermaid dependency graph generated in CI and published to docs site per AgDR-0147

External sources:

- [`eslint-plugin-boundaries` (npm)](https://www.npmjs.com/package/eslint-plugin-boundaries)
- [`eslint-plugin-boundaries` GitHub (javierbrea)](https://github.com/javierbrea/eslint-plugin-boundaries)
- [JS Boundaries documentation site](https://www.jsboundaries.dev/docs/quick-start/)
- [`dependency-cruiser` GitHub (sverweij)](https://github.com/sverweij/dependency-cruiser)
- [`dependency-cruiser` (npm)](https://www.npmjs.com/package/dependency-cruiser)
- [`@softarc/sheriff` GitHub (rejected — smaller community)](https://github.com/softarc-consulting/sheriff)
- [`good-fences` GitHub (rejected — unmaintained)](https://github.com/smikula/good-fences)
- [`ArchUnitTS` GitHub (rejected as primary, complementary trip-wire)](https://github.com/LukasNiessen/ArchUnitTS)
- [Three Ways to Enforce Module Boundaries — comparison (Stefanos Lignos)](https://www.stefanos-lignos.dev/posts/nx-module-boundaries)
- [TypeScript Monorepo 2026 best practice (hsb.horse)](https://hsb.horse/en/blog/typescript-monorepo-best-practice-2026/)
- [TypeScript Project References (Nx blog) — deferred complementary layer](https://nx.dev/blog/typescript-project-references)
