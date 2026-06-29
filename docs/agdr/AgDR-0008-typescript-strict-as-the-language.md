---
id: AgDR-0008
timestamp: 2026-05-05T18:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/packages/typescript-config/base.json
    sha256: 85d833157710c1094f0da2181df693e085fc98d411e3c5a95e561a0029053234
---

# TypeScript with strict mode as the language for frontend and backend

> In the context of a paved-road where every frontend tool is TypeScript-native and OLS runs TS strict on both sides, I decided to commit TypeScript strict for frontend and backend, to achieve type safety, toolchain alignment, OLS continuity, and AI-agent fluency, accepting build/type-check overhead which is effectively zero.

## Context

- Every frontend AgDR so far ([AgDR-0041](AgDR-0041-react-as-frontend-framework.md) React, [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) Vite, [AgDR-0025](AgDR-0025-eslint-as-the-linter.md) ESLint with typescript-eslint type-checked, [AgDR-0112](AgDR-0112-vitest-as-unit-component-test-runner.md) Vitest, [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md) Playwright, [AgDR-0045](AgDR-0045-vite-plugin-pwa-as-canonical-service-worker-tool.md) vite-plugin-pwa) silently assumes TypeScript. This AgDR makes that assumption explicit and binding.
- OLS runs **TypeScript strict on both sides**: frontend TS 6.0.3 with `strict + noUncheckedIndexedAccess + noUnusedLocals/Parameters + noUncheckedSideEffectImports`, backend TS 5.7.3 with `strict + noUncheckedIndexedAccess`. lines 9, 27, 227.
- 2026 ecosystem: TypeScript is the default for any non-trivial JS/TS project; AI coding agents (including Claude Code and OpenCode) are materially more accurate on TypeScript than on plain JavaScript because the type signal disambiguates intent.
- The backend runtime is not yet decided ([AgDR pending: Node vs Bun]) — but both runtimes treat TypeScript as a first-class citizen (Bun executes TS natively; Node runs it via `tsx` or compiled output). The TypeScript decision therefore stands regardless of which runtime is picked next.
- OLS exposes a real divergence to fix on the paved road: TS 6 frontend vs TS 5.7 backend. The paved road default aligns front and back on the **same major version** to remove that divergence.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **TypeScript strict everywhere (front + back)** | Type safety; aligned with all chosen tooling; AI-agent accuracy boost; OLS continuity; single mental model across stacks; ecosystem default | Build / type-check overhead — null in practice since the toolchain already expects TS |
| TypeScript without strict | Slightly faster onboarding for newcomers from JS | Loses 80% of TS's value (`any` everywhere, optional chains hide bugs); accumulates technical debt; unsupported by ecosystem patterns that assume strict |
| Vanilla JavaScript | Zero compilation step | Loses every type guarantee; clashes with `typescript-eslint`, Vitest, RTL types, Playwright fixtures; would force re-deciding multiple earlier AgDRs |
| TypeScript front, JavaScript back | Each layer chooses its own | Splits mental models, doubles the convention surface, no clear benefit |
| TypeScript via JSDoc only (no `.ts` files) | No build step; compatible with vanilla JS runtime | Ergonomic regression; tooling support uneven; rare in SaaS in 2026 |
| Other backend language (Rust, Go, Elixir...) | Domain-specific advantages possible | Out of scope for a JS/TS-shape SaaS paved road; would supersede this AgDR for that project |

## Decision

Chosen: **TypeScript with strict mode for both frontend and backend**, because (1) **the whole toolchain already assumes TS**: typescript-eslint type-checked rules, Vitest with native TS, Playwright with TS-first fixtures, Vite + Bun + Node with TS support — picking anything else would force superseding multiple AgDRs already validated; (2) **OLS continuity validates the working pattern**: strict mode on both sides is in production, the only divergence (TS 6 vs 5.7) is a hygiene fix the paved road resolves by aligning front and back on the same major version; (3) **AI-agent accuracy is materially higher on TypeScript** — for an AI-led paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)), this directly compounds with every other choice; (4) **strict is non-negotiable**: TypeScript without strict mode loses ~80% of its value (`any` leaks, optional-chain blind spots) and would not pass the conformance hygiene the paved road sets elsewhere; (5) **single mental model**: front and back share the same language and the same strictness contract, removing per-layer cognitive switching cost.

This AgDR fixes the **language and the strictness mode**. The **specific tsconfig values** (target, module, moduleResolution, lib, jsx, paths, etc.) are tuned per project following the official TypeScript documentation and the per-tool guidance (Vite, Bun, Node, NestJS, Fastify, etc.). The paved road provides a starting point inherited from OLS, not a frozen contract.

## Consequences

- All paved-road source files use `.ts` / `.tsx`. JavaScript files are limited to mandatory tooling configs (e.g. `eslint.config.js` if a tool requires JS over TS for the config).
- **Strict mode is mandatory** in every project's `tsconfig.json` (`strict: true` plus `noUncheckedIndexedAccess: true` minimum, mirroring OLS).
- **Frontend and backend align on the same TypeScript major version** in a given project to avoid the OLS divergence (TS 6 front / TS 5.7 back). The paved-road default tracks the current stable major (currently TypeScript 6 in May 2026).
- **`tsconfig.json` values** follow the official TypeScript documentation and tool-specific guides — not hardcoded in this AgDR. Per OLS, the canonical extensions to `strict: true` include at least `noUncheckedIndexedAccess: true`; the frontend additionally uses `noUnusedLocals`, `noUnusedParameters`, and `noUncheckedSideEffectImports`.
- **Path aliases** default to `@/` → `src/` (OLS frontend pattern) — adjustable per project.
- **Shared `tsconfig.base.json`** convention recommended for monorepos or multi-package projects to avoid configuration drift; the paved road default for solo-package projects is a single `tsconfig.json` per project.
- **Type-checking in CI**: `tsc --noEmit` (or equivalent project-references mode) runs on every PR alongside the linter ([AgDR-0025](AgDR-0025-eslint-as-the-linter.md)).
- **Backend TypeScript runtime path** depends on the backend runtime AgDR coming next: Bun runs TS natively (no build step for dev), Node requires `tsx` for dev and `tsc` (or `swc`/`esbuild`) for production output.
- **A future paved-road project that chooses a non-TS backend** (Rust, Go, Elixir) will supersede this AgDR scoped to that project's backend — the frontend half still applies.

## Baseline & Deviations

**Baseline:** [TypeScript `tsconfig` reference — strict mode](https://www.typescriptlang.org/tsconfig#strict) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514181857/https://www.typescriptlang.org/tsconfig/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Strictness baseline | `strict: true` is the recommended starting point; `noUncheckedIndexedAccess` is documented separately as opt-in | `strict: true` PLUS `noUncheckedIndexedAccess: true` mandatory minimum on both frontend and backend | Closes a known unsoundness in array/record indexing that `strict` alone leaves; mirrors OLS production posture |
| Additional frontend flags | Not part of `strict` umbrella per vendor docs | `noUnusedLocals`, `noUnusedParameters`, `noUncheckedSideEffectImports` additionally enabled on frontend | Mirrors OLS frontend posture; raises hygiene at zero practical cost in a strict-mode codebase |
| Front/back version alignment | Vendor does not prescribe alignment between sub-projects | Frontend and backend align on the same TypeScript major version per project | Removes the OLS-observed TS 6 (front) / TS 5.7 (back) divergence to avoid type-feature drift between layers |

## Artifacts

- This AgDR
- TypeScript official site: <https://www.typescriptlang.org>
- TypeScript handbook on strict mode: <https://www.typescriptlang.org/tsconfig#strict>
- typescript-eslint type-checked guide: <https://typescript-eslint.io/getting-started/typed-linting>
- OLS reference: OLS (lines 9, 27, 227 — TS strict both sides, divergence flagged)
