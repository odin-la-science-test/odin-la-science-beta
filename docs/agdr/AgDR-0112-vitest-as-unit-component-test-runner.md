---
id: AgDR-0112
timestamp: 2026-05-05T15:30:00Z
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
  - subject: code
    mechanism: hash-pin
    config: vitest.config.ts
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-vitest-as-unit-component-test-runner.sh
---

# Vitest as the unit and component test runner

> In the context of a React + TypeScript + Vite paved-road, happy-dom, and jest-axe, I decided Vitest 4 as the unit/component test runner, to achieve Vite-native test integration and OLS continuity, accepting Vitest's younger ecosystem vs Jest.

## Context

- Vite is the bundler ([AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md)); the canonical 2026 pattern is Vitest because it shares Vite's transform pipeline, plugin system, and config — no parallel toolchain to maintain.
- React 19 + TypeScript ([AgDR-0041](AgDR-0041-react-as-frontend-framework.md)) makes React Testing Library + happy-dom (or jsdom) the de-facto component-testing approach.
- OLS already runs `vitest ^4.0.17` + `@vitest/coverage-v8` + `happy-dom ^20.8.9` + `@testing-library/react ^16.3.2` + `jest-axe ^10.0.0` (accessibility tests). lines 250-252.
- 2026 ecosystem: Vitest is the "2026 default" for new JS/TS projects per multiple sources; Nuxt, SvelteKit, Astro, and Angular tooling ship with or recommend Vitest. Jest remains larger by raw downloads (32M vs 4M weekly) but its ESM story and cold starts are widely flagged as friction.
- Accessibility enforcement is paved-road policy ([AgDR-0025](AgDR-0025-eslint-as-the-linter.md) requires jsx-a11y in lint); jest-axe extends that to runtime component tests so a11y violations fail tests, not just lint.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Vitest** | Vite-native (shared transforms/config); Jest-compatible API; full React Testing Library support; mature plugin ecosystem; OLS continuity; ~3.7-5× faster than Jest | Marginally slower than Bun test on pure runtime; happy-dom has occasional behavioral diffs from real browser jsdom |
| Jest | Largest market share (32M weekly DL); huge plugin ecosystem; battle-tested | ESM story still rough in 2026; cold starts noticeably slower; not Vite-native (separate transform pipeline) |
| Bun test | Fastest of the lot (~10× Vitest on pure runs) | Limited React Testing Library support; no jsdom (only happy-dom) — ruled out for serious React component testing today |
| Mocha + esbuild | Flexible, fast with esbuild | Requires assembling assertion lib + mock framework + reporter separately; more boilerplate per project |
| node:test | Zero-dep, built into Node 20+ | Minimal API; weak mock support; small ecosystem; not designed for React component testing |

## Decision

Chosen: **Vitest + React Testing Library + happy-dom + jest-axe**, because (1) **Vite-native is decisive**: sharing the transform pipeline with the bundler ([AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md)) eliminates a class of dev/test inconsistency bugs and removes a parallel toolchain to maintain; (2) **Jest-compatible API**: anyone with Jest experience writes Vitest tests with no learning curve, and the migration `jest → vi` is mechanical; (3) **OLS continuity**: the reference project runs this exact stack, so the paved road validates a working setup; (4) **a11y in tests, not just lint**: jest-axe in component tests catches a11y regressions at test time, not just at lint time — paired with [AgDR-0025](AgDR-0025-eslint-as-the-linter.md)'s `jsx-a11y`, this gives two enforcement layers; (5) **the speed-superior Bun test is ruled out today**: limited React Testing Library support and no jsdom kill it for serious React component work. Future swap to Bun test stays cheap if its React story matures via supersede AgDR.

## Consequences

- All paved-road frontend projects use Vitest as the unit and component test runner.
- Canonical stack on each project: `vitest`, `@vitest/coverage-v8`, `happy-dom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jest-axe`.
- npm scripts: `pnpm test:unit` runs Vitest, `pnpm test:unit:watch` for dev, `pnpm test:unit:coverage` for CI coverage runs.
- Coverage thresholds are a per-project ratchet, not shipped in the template: set them just below the first measured coverage so a regression fails CI, then ratchet up as the project matures (never above current). [AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md) §8 is the canonical policy.
- Test files colocated with source: `*.test.ts(x)` next to implementation; integration tests in `__tests__/` directories when crossing module boundaries.
- VS Code integration via the official Vitest extension (`vitest.explorer`); no separate Jest extension needed.
- Following the Testing Trophy 2026 model: integration tests (Vitest crossing multiple modules) carry the highest expected ROI, not isolated unit tests.
- **Testing layers deferred to separate AgDRs** (not blockers): visual regression (Chromatic / Percy / Playwright screenshots), performance budgets (Lighthouse CI — likely in the CI/CD AgDR), mutation testing (Stryker — used in OLS backend, optional), contract testing (Pact — relevant after the backend AgDR).
- E2E tests live in [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md) — Vitest does not handle them.

## Baseline & Deviations

**Baseline:** [Vitest documentation — Getting Started & Config](https://vitest.dev/guide/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260504125941/https://vitest.dev/guide/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Vite-native integration:** Vitest shares the Vite transform pipeline per vitest.dev "Why Vitest" — same config, same plugins; no parallel toolchain.
- **Coverage provider:** `@vitest/coverage-v8` per vitest.dev "Coverage" docs (V8 native, recommended over Istanbul for speed).
- **DOM environment:** `happy-dom` per vitest.dev "Test Environment" docs as supported environment for React component tests.
- **React testing:** React Testing Library + `@testing-library/jest-dom` + `@testing-library/user-event` per RTL docs and Vitest's documented compatibility.
- **A11y in tests:** `jest-axe` integration per its README; vitest.dev "Migrating from Jest" confirms Jest-compatible matcher integration works unchanged.
- **Test file convention:** `*.test.ts(x)` colocated with source per vitest.dev "Test Filtering" / globs reference.

## Artifacts

- This AgDR
- Vitest official site: <https://vitest.dev>
- Vitest comparisons doc: <https://vitest.dev/guide/comparisons>
- React Testing Library: <https://testing-library.com/docs/react-testing-library/intro/>
- jest-axe: <https://github.com/nickcolley/jest-axe>
- happy-dom: <https://github.com/capricorn86/happy-dom>
- OLS reference: OLS (lines 250-252)
- 2026 benchmark / adoption sources:
 - <https://www.pkgpulse.com/guides/bun-test-vs-vitest-vs-jest-test-runner-benchmark-2026>
 - <https://www.pkgpulse.com/blog/best-javascript-testing-frameworks-2026>
 - <https://www.atinatechnology.in/frontend-testing-in-2026/>
