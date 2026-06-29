---
id: AgDR-0117
timestamp: 2026-05-09T16:00:00Z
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
    config: templates/tests/.storybook/main.ts
    sha256: 340f53b5d7a610bcfd3a6e8b5ee593d21abf1ebfa7d42c6af8c1b2fc8b144f89
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-visual-regression-testing-storybook-test-runner-and-playwright-snapshots.sh
---

# Visual regression testing — Storybook addon-vitest (component behaviour/a11y) + Playwright `toHaveScreenshot` (all visual: component + E2E flow); Lost Pixel / Chromatic / Percy / Argos / reg-suit / BackstopJS rejected for paved road v1

> In the context of a Storybook + Playwright paved-road needing visual regression testing, where the Storybook Vitest addon covers component behaviour/a11y and Playwright screenshots cover visual regression, I decided `@storybook/addon-vitest` + Playwright `toHaveScreenshot` as the VRT stack, to achieve component + page coverage, accepting two-tool orchestration.

## Options Considered

### Component-level scope (Storybook stories)

| Option | Pros | Cons |
|--------|------|------|
| **`@storybook/test-runner` + Playwright `toMatchSnapshot`** | MIT/Apache; zero new boundary; first-class Storybook v10 path; baselines in git; Playwright HTML report | Review UX = read PNG diffs in GH Actions artifacts (no PR review UI) |
| Lost Pixel OSS | MIT core; first-class Storybook + shadcn guides; better story enumeration + diff engine | +1 boundary; review UX identical to test-runner without paid Platform — marginal gain doesn't justify token |
| Chromatic SaaS | Best DX; PR review UI; TurboSnap; deepest integration (made by Storybook team) | Proprietary; free tier 5k snaps/mo (caps fast); $149/mo+ clashes AgDR-0003 |
| Percy (BrowserStack) | Stronger cross-browser E2E | Same SaaS objection as Chromatic; weaker Storybook ergonomics |
| Argos CI cloud | Polished PR review UI | OSS core but **self-host not officially supported** turnkey; clash free-self-host |
| reg-suit | MIT; storage layer | BYO capture; more glue than Lost Pixel for less density |
| BackstopJS | MIT mature | Maintenance mode; Puppeteer-first; no Storybook v10 native |
| DIY pixelmatch / odiff | Total control | High friction, low payoff |

### E2E flow-level scope (full pages along user journeys)

| Option | Pros | Cons |
|--------|------|------|
| **Playwright `toHaveScreenshot`** | Apache-2.0; built-in (zero deps added); per-test threshold + masks + animation freezing; HTML diff report | Baselines in git increase repo size on screenshot churn |
| Use Storybook story for full pages | Reuses Layer 1 tooling | Storybook is for components, not multi-page flows; auth + routing + API state mismatch |
| Cypress visual plugins | Mature ecosystem | Cypress is not on the paved road (Playwright is — AgDR-0115) |

### "No VRT" baseline

| Option | Pros | Cons |
|--------|------|------|
| Rely on PR review eyeballs | Zero infra | Visual regression is a mechanical defect class per AgDR-0156 fitness functions — humans alone fail verifier coverage |

## Decision

Adopt **a two-layer VRT stack using only tools already committed to the paved road**, **because** Storybook v10 (AgDR-0116) and Playwright (AgDR-0115) are already on the paved road and their first-party primitives (`@storybook/addon-vitest` for component behaviour/a11y via Vitest browser mode; Playwright `toHaveScreenshot` for all visual regression — component stories + E2E flows) cover both scopes without adding a new vendor — every alternative (Lost Pixel / Chromatic / Percy / Argos / reg-suit / BackstopJS) requires a new boundary token that delivers only marginal review-UX gain over reading PNG diffs in CI artifacts:

### Layer 1 — Component-level (per Storybook story)

`@storybook/addon-vitest` (the v10 successor to the deprecated `@storybook/test-runner`) runs every story as a Vitest browser-mode test — interaction (`play`) + accessibility (axe) assertions — without a running Storybook server. Component **visual** regression is captured by Playwright `toHaveScreenshot` against the built Storybook static, keeping all screenshot baselines on one tool. Every `*.stories.tsx` co-located per AgDR-0116 / AgDR-0046 is automatically both a behaviour case (addon-vitest) and a VRT case (Playwright).

### Layer 2 — E2E flow-level (per critical user journey)

Playwright `toHaveScreenshot` runs inside the existing Playwright E2E suite (per AgDR-0115), capturing full-page snapshots on key journeys defined by the AgDR-0111 e2e budget (auth flow, primary CRUD flow, billing checkout, etc.). Catches cross-component integration drift that story-level VRT cannot see.

### Tier-2 fitness function (per AgDR-0156)

Both layers run in the Forgejo Actions CI workflow. A snapshot mismatch fails the job; PR is blocked until the diff is either explained (intentional UI change → update baseline) or fixed (regression → revert/repair). Diffs are reviewed via Forgejo Actions artifacts (PNG outputs + Playwright HTML report).

### Rejected for paved road v1

- **Lost Pixel** (OSS or Platform), **Chromatic**, **Percy**, **Argos cloud / self-host**, **reg-suit**, **BackstopJS**, **DIY pixelmatch/odiff**, and **"no VRT"** — for the reasons in the Y-statement and table above.

### Trip wires documented

- **Reopen Lost Pixel OSS** if `@storybook/test-runner` story enumeration or raw Playwright diffs become a daily DX blocker (e.g., diff signal-to-noise ratio drops, baseline management gets unwieldy past N stories).
- **Reopen Chromatic / Argos cloud** when team scales past the point where self-hosted VRT maintenance time exceeds the paid-seat cost of a SaaS solution.
- **Reopen review-UX strategy** if reading PNG diffs in GH Actions artifacts materially slows PR review beyond the AgDR-0155 1-business-day SLA — at that point evaluate Lost Pixel Platform / Chromatic / Argos cloud jointly.
- **Reopen tool choice** if Storybook v10's testing pivot stalls (>6 months between minor releases on `@storybook/addon-vitest`).

### Token budget

McKinley innovation tokens spent: **0**. Storybook v10 + Playwright + Vitest are already committed (AgDR-0116, AgDR-0115, AgDR-0112). `@storybook/test-runner` and `toHaveScreenshot` are first-party features of those existing tools — no new vendor, no new ecosystem, no new license to audit.

## Consequences

### Scope boundary clarification

- Component VRT (Layer 1) **does not** replace Storybook `addon-a11y` (story-level a11y scan per AgDR-0116 baseline addons).
- E2E flow VRT (Layer 2) **does not** replace E2E functional tests (clicks, form submissions, assertions per AgDR-0115) — VRT runs alongside, not instead.
- Full-page accessibility automation (e.g., `@axe-core/playwright` on E2E flows) is a **separate future AgDR** (out of scope here).

### Operational tuning out of scope

The following are operational config decided per-repo, NOT in this AgDR:

- Per-test snapshot threshold (`maxDiffPixels`, `maxDiffPixelRatio`)
- Masked regions for non-deterministic content (timestamps, animations)
- Viewport matrix (mobile / tablet / desktop coverage)
- Story exclusion patterns (e.g., stories that intentionally non-deterministic)
- Retry policy for flaky pixel diffs
- Baseline storage strategy (in-repo `*-snapshots/` vs git-LFS vs artifact-only)

These live in `.storybook/test-runner.ts`, `playwright.config.ts`, and per-test options.

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

This AgDR adds two Tier-2 verifiers:

- Storybook test-runner snapshot diff (component-level UI regression)
- Playwright `toHaveScreenshot` (page-level UI regression on critical flows)

Combined, they mechanically verify visual stability of (a) every catalogued component primitive (AgDR-0116 catalog) and (b) every critical user journey (AgDR-0111 e2e budget).

## Baseline & Deviations

**Baseline:** [Storybook test-runner](https://storybook.js.org/docs/writing-tests/test-runner) + [Playwright visual comparisons (`toHaveScreenshot`)](https://playwright.dev/docs/test-snapshots) — **Accessed:** 2026-05-26 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20250512095611/https://storybook.js.org/docs/writing-tests/test-runner <!-- # agdr-skip-url-check -->
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Component-level path:** `@storybook/addon-vitest` (Vitest browser mode) for behaviour/a11y — the documented Storybook v10 testing path (the `@storybook/test-runner` successor); component visual via Playwright `toHaveScreenshot` on the built static, no custom orchestrator.
- **E2E flow-level VRT path:** Playwright's first-party `toHaveScreenshot` used inside the existing E2E suite per AgDR-0115 — no third-party VRT library.
- **Baseline storage:** In-repo baselines under Playwright's documented `<spec>.spec.ts-snapshots/` convention and Storybook test-runner's baseline path convention.
- **Review-UX:** GH Actions artifacts (PNG diffs + Playwright HTML report) — the documented OSS review path; no proprietary cloud diff viewer.
- **Both layers as documented:** Story-level (every `.stories.tsx` is automatically a VRT case via auto-enumeration) + flow-level (per critical journey from AgDR-0111 e2e budget) — both per the first-party Storybook + Playwright documentation, no patches.
- **Operational tuning out of scope:** Per-test `maxDiffPixels`, masked regions, viewport matrix, story exclusion patterns — all live in upstream-documented config files (`.storybook/test-runner.ts`, `playwright.config.ts`).

## Artifacts

- Storybook test-runner config: `apps/web/.storybook/test-runner.ts`
- Storybook component snapshots (in-repo): `apps/web/src/**/__snapshots__/` (or per `test-runner` baseline path)
- Playwright E2E snapshots (in-repo): `apps/web/e2e/**/*.spec.ts-snapshots/`
- CI workflow: `.forgejo/workflows/test.yml` (extends with Storybook test-runner step + Playwright VRT step)
- Cross-references: AgDR-0116 (catalog) provides the story corpus; AgDR-0115 (Playwright) provides the E2E runtime; AgDR-0111 (testing strategy) defines critical-flow scope; AgDR-0156 (fitness functions) tracks coverage

External sources:

- [Storybook Vitest addon (official — the v10 test-runner successor)](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon)
- [Storybook test-runner (official — superseded by the Vitest addon)](https://storybook.js.org/docs/writing-tests/integrations/test-runner)
- [Storybook snapshot testing docs](https://storybook.js.org/docs/writing-tests/snapshot-testing)
- [Playwright visual comparisons (`toHaveScreenshot`)](https://playwright.dev/docs/test-snapshots)
- [Markus Oberlehner — Storybook + Playwright VRT for free](https://markus.oberlehner.net/blog/running-visual-regression-tests-with-storybook-and-playwright-for-free)
- [pow.rs — Playwright VRT in Storybook](https://pow.rs/blog/playwright-vrt/)
- [LogRocket — Storybook VRT with Lost Pixel (rejected alternative)](https://blog.logrocket.com/storybook-visual-regression-testing-lost-pixel-react/)
- [Lost Pixel — shadcn-ui VRT guide (rejected alternative)](https://www.lost-pixel.com/blog/visual-regression-testing-of-shadcn-ui-with-storybook)
- [Chromatic pricing (rejected — paid past 5k snaps/mo)](https://www.chromatic.com/pricing)
- [Percy pricing (rejected — paid SaaS)](https://percy.io/pricing)
- [Argos CI pricing (rejected — self-host not turnkey)](https://argos-ci.com/pricing)
- [reg-suit (rejected — glue layer)](https://github.com/reg-viz/reg-suit)
- [BackstopJS (rejected — legacy)](https://github.com/garris/BackstopJS)
- [Bug0 — Best VRT Tools 2026](https://bug0.com/knowledge-base/visual-regression-testing-tools)
