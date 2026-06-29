---
id: AgDR-0115
timestamp: 2026-05-05T15:35:00Z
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
    config: templates/tests/playwright.config.ts
    sha256: 9249351668d856a68e9f14a43f247a8895db16fa896467d7981ab3f0dc4a1f66
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-playwright-as-e2e-test-framework.sh
---

# Playwright as the end-to-end test framework

> In the context of a paved-road needing E2E tests across modern browsers, I decided to use Playwright as the E2E framework, to achieve OLS continuity, cross-browser E2E incumbent, and trace-debug ergonomics, accepting Chromium-only baseline.

## Context

- The frontend is React 19 + TypeScript ([AgDR-0041](AgDR-0041-react-as-frontend-framework.md)); E2E tests must drive a real browser, not a DOM emulator.
- OLS already runs `@playwright/test ^1.59.1` against Chromium with vite preview as the CI server (eliminates on-the-fly compilation flakiness), 2 workers in CI, 60s timeout, 2 retries (`apps/web/playwright.config.ts` + the `e2e` CI job).
- 2026 ecosystem signals are unambiguous: npm registry API (week of 2026-06-05): `playwright` ~60.4M weekly downloads (`@playwright/test` ~39.8M) vs `cypress` ~6.0M — ~10× overall, ~6.6× on the runner-to-runner (`@playwright/test` vs `cypress`) comparison. State of JS 2025 (published February 2026) reports 94% retention for Playwright vs 57% for Cypress — a 37-point gap, the widest ever recorded between the two (30 pts in 2024, 24 in 2023).
- CI economics: Playwright's parallel workers and `--shard` are native to the OSS runner; Cypress parallelization requires recording runs to Cypress Cloud (`--record`), i.e. the orchestration tier is SaaS-gated.
- Cross-browser coverage matters for a SaaS targeting general web users; only Playwright (and Selenium) ship first-class support for WebKit/Safari without third-party adapters.
- Accessibility enforcement is paved-road policy; `@axe-core/playwright` (Deque-official, [AgDR-0118](AgDR-0118-axe-core-playwright-as-e2e-accessibility-ci-tool.md)) extends a11y checks from the component-test layer into real-browser E2E flows.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Playwright** | ~60M weekly DL (10× Cypress), 94% retention in State of JS 2025; native cross-browser (Chromium/Firefox/WebKit); parallelism + sharding native to the OSS runner; multi-language; auto-wait; OLS continuity | Component testing API still experimental — handled by Vitest instead |
| Cypress | Best DX for web-only DOM-based testing; time-travel debugger; mature component testing | ~10× fewer downloads than Playwright; no first-class WebKit; parallelization gated behind Cypress Cloud; 57% retention in State of JS 2025 (down from 93% in 2019, gap widening every year); JS/TS only |
| WebdriverIO | Maximum flexibility; mobile + web from one tool; smart React selectors | Significantly more setup complexity; not the path of least resistance for a pure web SaaS |
| Puppeteer | Deep Chrome DevTools control; great for scraping/PDF/perf | Chrome-only; not a full E2E test framework (no built-in test runner / fixtures / reporting) |
| TestCafe | Proxy-based, no WebDriver, simple cross-browser | Stagnant ecosystem; satisfaction trending down |
| Selenium | Broadest language support; legacy interop | Slow; clunky API; not the modern default for greenfield |

## Decision

Chosen: **Playwright + @axe-core/playwright**, because (1) **market leadership is unambiguous in 2026**: ~60M weekly downloads (10× Cypress), 94% State-of-JS-2025 retention (37-point gap vs Cypress at 57%, the widest ever), and adoption by every major framework's E2E example — picking anything else here is contrarian for no measurable benefit; (2) **cross-browser is native**: Chromium / Firefox / WebKit support out of the box closes the Safari gap that Cypress structurally cannot match for a SaaS targeting general web users; (3) **CI economics**: parallel workers and sharding ship in the OSS runner, while Cypress gates run-orchestration behind Cypress Cloud — at scale this dominates the comparison; (4) **OLS continuity**: the reference project's Playwright + vite-preview-in-CI pattern is already validated, including the flakiness-elimination trick of pre-building before tests; (5) **a11y in real browsers**: `@axe-core/playwright` extends accessibility enforcement from the component-test layer ([AgDR-0112](AgDR-0112-vitest-as-unit-component-test-runner.md)) into real cross-browser flows — the a11y enforcement chain (jsx-a11y in lint → story/component checks → `@axe-core/playwright` in E2E) is specified in [AgDR-0118](AgDR-0118-axe-core-playwright-as-e2e-accessibility-ci-tool.md) and [AgDR-0141](AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md).

## Consequences

- All paved-road E2E suites use Playwright. Browsers tested in CI default to Chromium minimum; Firefox + WebKit added when the SaaS needs cross-browser correctness guarantees (decided per project, not by this AgDR).
- Canonical stack on each project: `@playwright/test`, `@axe-core/playwright` (the community `axe-playwright` wrapper is explicitly rejected by [AgDR-0118](AgDR-0118-axe-core-playwright-as-e2e-accessibility-ci-tool.md)).
- CI pattern (mirroring OLS): tests run against `vite preview` (production-built static server) rather than `vite dev` — eliminates on-the-fly compilation as a flakiness source. The build step is a CI prerequisite to E2E.
- Defaults aligned with OLS lessons: 2 workers in CI (low concurrency for stability over speed), 60s test timeout, 2 retries on failure. Local runs use full parallelism.
- npm scripts: `pnpm test:e2e` runs Playwright, `pnpm test:e2e:ui` opens Playwright's UI mode for debugging, `pnpm test:e2e:install` installs browsers (CI prerequisite).
- VS Code integration via the official Playwright extension (`ms-playwright.playwright`).
- E2E test files live in `e2e/` at project root, separate from Vitest's colocated `*.test.ts(x)` — keeps the two test surfaces visually distinct.
- **Component testing stays in Vitest**, not Playwright Component Testing — the Vitest path is mature, RTL-native, and shared with the rest of the unit/component layer.
- **Visual regression** is **not covered here** — when needed, the path is either Playwright's built-in screenshot assertions (cheap, in-repo) or a hosted service like Chromatic or Percy. A separate AgDR will formalize that choice when a project's UI design system justifies it.
- **Performance / Lighthouse** is **not covered here** — likely owned by the CI/CD AgDR via Lighthouse CI as a separate job, not via Playwright.

## Baseline & Deviations

**Baseline:** [Playwright documentation — Best Practices](https://playwright.dev/docs/best-practices) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/20260413214629/https://playwright.dev/docs/best-practices
**SourceTier:** vendor-docs
**Alignment:** Partial

Per-claim vendor pages (the numeric defaults below live on sibling pages, not on Best Practices itself): `webServer` → [test-webserver](https://playwright.dev/docs/test-webserver); workers default → [api/class-testconfig](https://playwright.dev/docs/api/class-testconfig) + [ci](https://playwright.dev/docs/ci); retries → [test-retries](https://playwright.dev/docs/test-retries); timeout → [test-timeouts](https://playwright.dev/docs/test-timeouts). All re-verified 2026-06-12.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Test target server | `webServer` config is flexible: deployed env, dev server, or local static server (`docs/test-webserver`) | `vite preview` (production-built static server), not `vite dev` | Eliminates on-the-fly compilation as a flakiness source — same pattern OLS validated |
| CI parallelism | Default `workers: 50%` of logical cores applies **locally**; for CI the vendor recommends `workers: 1` "to prioritize stability and reproducibility" (`docs/ci`) | `workers: 2` in CI | OLS-validated middle ground: more throughput than the vendor's CI default of 1, still stable on shared runners |
| Retries | `retries: process.env.CI ? 2 : 0` — retry on CI only (`docs/test-configuration`) | `retries: 2` in CI, `0` locally | Matches vendor's CI guidance; explicit pin per project |
| Timeout | Default `testTimeout: 30s` (`docs/test-timeouts`) | `60s` | Network-bound flows in the SaaS app exceed 30s on slow CI runners; OLS-validated |
| Browser matrix | Scaffolded default projects: Chromium + Firefox + WebKit (`docs/best-practices`) | Chromium-only minimum; Firefox + WebKit added per-project when cross-browser correctness justified | CI minute cost vs cross-browser coverage trade-off decided per project, not by this AgDR |
| A11y integration | Playwright docs do not include axe by default | `@axe-core/playwright` mandatory for paved-road E2E suites | Extends the a11y enforcement chain (jsx-a11y → story/component checks → `@axe-core/playwright`, per AgDR-0118/0141) into real browsers |

## Artifacts

- This AgDR
- Playwright official site: <https://playwright.dev>
- @axe-core/playwright (Deque official): <https://www.npmjs.com/package/@axe-core/playwright>
- OLS reference: `apps/web/playwright.config.ts` + `.forgejo/workflows/web-deploy.yml` (`e2e` job)
- 2026 adoption sources (primary only — the SEO-farm comparisons previously cited here were purged 2026-06-12 after a source audit; tech-insider.org is now in `fragments/citation-quality/ai-farm-denylist.txt`):
 - State of JS 2025 testing results (retention 94% vs 57%): <https://2025.stateofjs.com/en-US/libraries/testing/>
 - npm registry downloads API (accessed 2026-06-12): <https://api.npmjs.org/downloads/point/last-week/playwright>, <https://api.npmjs.org/downloads/point/last-week/cypress>
 - Cypress Cloud parallelization requirement: <https://docs.cypress.io/cloud/features/smart-orchestration/parallelization>
