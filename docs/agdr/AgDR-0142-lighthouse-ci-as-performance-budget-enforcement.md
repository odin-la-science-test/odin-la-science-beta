---
id: AgDR-0142
timestamp: 2026-05-05T16:30:00Z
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
    config: templates/frontend/.lighthouserc.json
    sha256: 7861260a85793546b79d01d4944d65d6f242f3f30b5fb05c98724c58cdd727f8
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-lighthouse-ci-as-performance-budget-enforcement.sh
---

# Lighthouse CI as the synthetic performance budget enforcement

> In the context of a Vite SPA paved-road needing automated perf regression detection, I decided Lighthouse CI as the synthetic perf budget enforcement, to achieve OLS continuity and CI-blocking perf regressions, accepting synthetic-test trade-offs vs RUM.

## Context

- The frontend is Vite SPA ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)) served as static assets — performance is the developer's responsibility, no SSR magic to lean on.
- OLS already runs `@lhci/cli@0.14.x` with budgets `LCP < 2.5s`, `CLS < 0.1`, `TBT < 300ms`, `accessibility ≥ 0.8`, on a weekly run against staging (Tuesday 5h UTC). line 180.
- Industry consensus 2026: pair **synthetic** measurement (Lighthouse) with **field** measurement (RUM, web-vitals.js sent to an endpoint). Synthetic detects what to fix; RUM detects whether you have a problem at scale. This AgDR covers the synthetic side only; RUM stays deferred.
- Lighthouse CI is the official Google wrapper for running Lighthouse in CI: configurable budgets via `.lighthouserc.js` / `.lighthouserc.json`, multi-run with median assertion to absorb flakiness, native GitHub Action.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Lighthouse CI (`@lhci/cli`)** | Official Google tool; OSS; native GitHub Action; configurable budgets per category and per metric; median assertion mode for flakiness control; OLS continuity; ecosystem standard | Synthetic-only (no RUM); can be flaky on shared CI runners — mitigated by median assertion |
| Sitespeed.io | OSS, more comprehensive (multi-page crawl, waterfall, video, comparisons); self-hostable | Heavier setup than Lighthouse CI; overkill for a paved-road default; smaller community than Lighthouse |
| WebPageTest | Very detailed (waterfall, filmstrip, multi-location); self-host possible (private instance) | Slow per-run — not adapted to PR-frequency CI; better as ad-hoc deep-dive tool |
| PageSpeed Insights API | Lighthouse + CrUX field data combined; web UI free | Not designed for CI gating; rate-limited free tier; better as periodic dashboard |
| GTmetrix / DebugBear / Calibre / SpeedCurve / Treo | Polished SaaS products; some include RUM | Vendor lock-in; paid; out of step with our self-hosted preference |
| Custom `chrome-launcher` + Lighthouse npm script | Full control | Reinvents what Lighthouse CI already does; more code to maintain |

## Decision

Chosen: **Lighthouse CI (`@lhci/cli`)**, because (1) **it is the official Google tool** that everyone in the React/Vite ecosystem uses for CI-time performance gating — choosing anything else would be contrarian for no benefit; (2) **OLS continuity**: the reference project runs the exact tool with documented budgets, so the paved road validates a working setup; (3) **median assertion mode** absorbs the per-run flakiness that single-shot Lighthouse measurements suffer from on shared CI runners; (4) **budget configuration is per-project**: Lighthouse CI lets each project ship its own `.lighthouserc.js` rather than forcing a one-size-fits-all set on the paved road; (5) **non-destructive failure mode**: the build can fail (hard gate) or warn (soft gate) per assertion — useful for ratcheting standards over time as projects mature.

## Consequences

- All paved-road frontend projects integrate Lighthouse CI in their Forgejo Actions pipeline (the broader CI/CD pipeline definition will land in a separate AgDR — this AgDR commits to the tool, not the full workflow shape).
- Each project ships a `.lighthouserc.js` (or `.json`) at the repo root. **Exact budgets follow the official Lighthouse CI documentation** and are tuned per project — they are not hardcoded in this AgDR. The paved-road default starting point mirrors OLS conventions:
 - Performance category budgets on Core Web Vitals (`LCP`, `INP`, `CLS`, `TBT`)
 - Accessibility category as a separate hard threshold
 - Best Practices and SEO categories tracked but not necessarily blocking by default
- Lighthouse CI runs in **median assertion mode** with at least 3 runs per URL to absorb single-run flakiness.
- The CI run targets the **production-built artifact** (`vite build` + `vite preview` or the deployed staging URL), not the dev server — same pattern as Playwright in [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md).
- **Real-user monitoring (RUM)** via `web-vitals.js` shipped to an observability endpoint is **out of scope for this AgDR** — to be addressed when the observability AgDR is opened. RUM and Lighthouse CI are complementary, not alternative.
- **Deep diagnostic audits** (waterfall, filmstrip, multi-location) when investigating a specific regression — use WebPageTest ad-hoc, not in CI.
- Budgets are expected to **ratchet up** as projects mature — a project that ships at score 70 today should not be allowed to regress to 60, and should target 80+ over time. This is per-project hygiene, not paved-road policy.

## Baseline & Deviations

**Baseline:** [Lighthouse CI documentation — Configuration & Assertions](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260414151745/https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Assertion mode | LHCI docs document several assertion modes (`mode: warn` / `error`, single-run, median-run) without prescribing one | Median assertion mode with ≥3 runs per URL | Single-shot Lighthouse measurements are flaky on shared CI runners; median over 3 absorbs noise per LHCI flakiness guidance |
| Test target | LHCI docs accept local server, static dist, or deployed URL | Production-built artifact (`vite build` + `vite preview` or deployed staging URL), never `vite dev` | Mirrors the [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md) pattern; dev-server measurements include compilation overhead irrelevant to user-facing perf |
| Budgets | LHCI ships no default budgets — `.lighthouserc.js` is required per project | Paved-road starting set: Performance + Core Web Vitals (`LCP`, `INP`, `CLS`, `TBT`) blocking; Accessibility hard threshold; Best Practices / SEO tracked but not necessarily blocking; per-project tuning expected | LHCI deliberately does not prescribe budgets; the paved-road starting point is opinionated but explicitly per-project tunable + ratcheting expected |
| Failure mode | LHCI supports both hard-block and warn-only assertions per category | Hard-block on Performance + Accessibility by default; warn-only on Best Practices / SEO | Performance + a11y are non-negotiable paved-road floors; other categories allowed to ratchet upward without blocking initial adoption |

## Artifacts

- This AgDR
- Lighthouse CI: <https://github.com/GoogleChrome/lighthouse-ci>
- Lighthouse CI assertions docs: <https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md#assertions>
- Lighthouse: <https://developer.chrome.com/docs/lighthouse>
- Core Web Vitals: <https://web.dev/articles/vitals>
- OLS reference: OLS (line 180 — `@lhci/cli@0.14.x`, `.lighthouserc.js`, `lighthouse.yml`)
- Comparison sources used:
 - <https://www.pagespeedmatters.com/resources/blog/pagespeed-insights-vs-gtmetrix-vs-webpagetest-vs-lighthouse-2026>
 - <https://www.singlegrain.com/artificial-intelligence/best-core-web-vitals-tools-in-2026/>
 - <https://www.rumvision.com/blog/understanding-the-difference-between-core-web-vitals-tools/>
