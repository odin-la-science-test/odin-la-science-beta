---
id: AgDR-0030
timestamp: 2026-05-09T18:00:00Z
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
    script: scripts/fitness/run-size-limit-as-bundle-size-budget-tool.sh
---

# `size-limit` (Andrey Sitnik, MIT) as the bundle-size budget tool — complementary to Lighthouse CI `resource-summary` (AgDR-0142); bundlewatch / bundlesize2 / bundle-stats / `vite-plugin-bundlesize` / Webpack-Analyzer / DIY rejected

> In the context of a Vite + React paved-road needing bundle-size budget enforcement in CI, where size-limit is bundle-size budget tool with complementary lint-rule plugins, I decided size-limit as the bundle-size budget tool, to achieve CI-blocking bundle bloat regressions, accepting size-limit config-file overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`size-limit` + `andresz1/size-limit-action`** (MIT) | Boring default; recent releases; build-tool-agnostic via `@size-limit/file`; PR comment with diff; presets for app / small-lib / big-lib; 0 tokens | No native Vite plugin (file-mode is the path) |
| bundlewatch (MIT) | Used by Bootstrap | v0.4.2 (Apr 2024) momentum stagnant; **PR status requires external `service.bundlewatch.io` SaaS** clash AgDR-0003 |
| bundlesize / bundlesize2 (MIT) | Once popular | Unmaintained (no release 12+ months); legacy |
| bundle-stats (relative-ci, MIT) | Per-module deltas; duplicate detection; Vite/Rollup/Rspack | Report-oriented not gate-oriented; pairs with RelativeCI SaaS for review UX |
| vite-plugin-bundlesize (drwpow, MIT) | Vite-native; fails `vite build` directly | Smaller community; couples budget to bundler choice |
| Webpack Bundle Analyzer | Mature | Webpack-only; clash AgDR-0024 Vite |
| Visualizers (`rollup-plugin-visualizer`, `vite-plugin-bundle-visualizer`) | Treemap analysis | No CI gate — visualization only |
| CodSpeed | Free OSS tier | Runtime micro-bench, not bundle size; paid private repos |
| DIY shell `du` + threshold | Zero deps | No gzip/brotli math; no PR comment; maintenance burden |
| Lighthouse `resource-summary` alone | Already adopted (AgDR-0142) | Runtime ~30s/run; per-route URL setup; **kept as complementary, not replacement** |

## Decision

Adopt **`size-limit`** (MIT, Andrey Sitnik) with **`@size-limit/file`** mode pointed at Vite's `dist/assets/*.{js,css}` build output, posted as PR comment via **`andresz1/size-limit-action`** (MIT), **because**:

1. `size-limit` is the boring industry-default for build-time bundle-size budgets in 2026 — high adoption, recent releases, broad preset coverage.
2. Build-tool-agnostic `@size-limit/file` mode introduces zero coupling to AgDR-0024 Vite — survives any future bundler change.
3. Pure OSS MIT path with no SaaS dependency (unlike `bundlewatch` which requires `service.bundlewatch.io`) — satisfies AgDR-0003.
4. PR comment ergonomics via `size-limit-action` are first-class for the AgDR-0155 review process.

Operational config (concrete byte budgets per chunk, brotli vs gzip, ignore patterns, per-route vs per-asset thresholds) belongs in `.size-limit.json` and is **out of scope for this AgDR** — operational tuning, not architectural decision.

## Consequences

### Two-layer bundle/perf budget stack

| Layer | Quoi | Quand | Tool | AgDR |
|---|---|---|---|---|
| **Build-time static asset budget** | bytes per built chunk on disk (gzip/brotli) | seconds | `size-limit` | **AgDR-0030 (this)** |
| **Runtime per-route delivered budget** | transferred bytes per navigation | ~30s/run | Lighthouse CI `resource-summary` | AgDR-0142 |

The two layers run on different engines at different scopes and feedback latencies — they are complementary, not redundant. AgDR-0130 (Web Vitals SRE umbrella) is the policy umbrella that both serve.

### Strategic orientation (without prescribing values)

- **Per-entry-chunk hard cap at build time** via `size-limit` — catches "the entry chunk got fat" regressions (e.g., accidental `import * as`, dependency bump bloat).
- **Per-route runtime byte budget via Lighthouse `resource-summary`** — catches "this lazy-loaded route ballooned in transferred bytes" regressions that only manifest after navigation.

Concrete numbers (KB thresholds, ratios) are operational and tuned per app evolution.

### Tier-2 fitness function (per AgDR-0156)

`size-limit` runs in the Forgejo Actions CI workflow as a Tier-2 verifier of AgDR-0130 SRE / Web Vitals performance discipline at build time. A budget violation fails the build job; PR is blocked until the regression is either fixed or the budget is intentionally raised with code-review approval (per AgDR-0155).

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

This AgDR adds a build-time Tier-2 verifier for AgDR-0130 (Web Vitals + perf budgets) at static-asset-byte granularity, complementing AgDR-0142 Lighthouse CI which covers runtime per-route delivered-byte granularity.

### Trip wires documented

- **Reopen `vite-plugin-bundlesize`** if Vite-native ergonomics (failing `vite build` directly) become a decisive DX advantage AND its community matures.
- **Reopen `bundle-stats` (relative-ci)** if per-module diff analysis becomes valuable as the team grows past ~10 devs (review-time analysis, not gate enforcement).
- **Reopen `bundlewatch`** only if `size-limit` maintenance lapses (>6 months) AND `service.bundlewatch.io` adds an officially-supported self-host option that satisfies AgDR-0003.
- **Reopen tool choice** if Vite ships a first-party budget gate that supersedes the third-party tool category.

### Token budget

McKinley innovation tokens spent: **0**. Single npm devDep + single GitHub Action inside the existing AgDR-0107 CI workflow + AgDR-0022 Turborepo task pipeline. Build-tool-agnostic `@size-limit/file` mode introduces zero coupling to AgDR-0024 Vite.

## Baseline & Deviations

**Baseline:** [`size-limit` README (ai/size-limit)](https://github.com/ai/size-limit) + [`andresz1/size-limit-action`](https://github.com/andresz1/size-limit-action) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260510184811/https://github.com/ai/size-limit
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- **`@size-limit/file` mode for build-tool-agnostic budgets:** size-limit docs document the `@size-limit/file` preset as the bundler-agnostic mode pointed at built asset globs — adopted verbatim against Vite `dist/assets/*.{js,css}`.
- **PR-comment workflow via official GitHub Action:** `andresz1/size-limit-action` README documents the PR-comment-with-diff-vs-base workflow — adopted as documented.
- **Config location:** README accepts either `.size-limit.json` or `package.json#size-limit` — paved road uses the same options.
- **Build-must-run-first CI ordering:** README requires the build step (here Turborepo `build` per AgDR-0022) to run before size-limit so `dist/` exists — adopted in CI workflow.
- **Complementary positioning vs runtime tools:** size-limit docs explicitly frame it as a build-time gate, distinct from runtime perf measurement — composed with Lighthouse CI `resource-summary` (AgDR-0142) per docs intent.

## Artifacts

- Budget config: `.size-limit.json` (or `package.json#size-limit`) at the relevant app root (e.g., `apps/web/`)
- CI workflow: `.forgejo/workflows/test.yml` (extends with `size-limit-action` step; Turborepo `build` task per AgDR-0022 must run first to produce `dist/`)
- PR comment: posted automatically by `andresz1/size-limit-action` with byte diff vs base branch
- Cross-references: AgDR-0142 Lighthouse `resource-summary` (runtime per-route layer), AgDR-0130 (perf-budget umbrella), AgDR-0156 (fitness-functions tracking)

External sources:

- [`size-limit` (npm)](https://www.npmjs.com/package/size-limit)
- [`size-limit` GitHub (ai/size-limit)](https://github.com/ai/size-limit)
- [`andresz1/size-limit-action` GitHub Action (MIT)](https://github.com/andresz1/size-limit-action)
- [`bundlewatch` GitHub (rejected — SaaS-bridge for PR status)](https://github.com/bundlewatch/bundlewatch)
- [`bundlesize2` GitHub (rejected — unmaintained)](https://github.com/siddharthkp/bundlesize2)
- [`bundle-stats` GitHub (relative-ci, rejected as primary)](https://github.com/relative-ci/bundle-stats)
- [`vite-plugin-bundlesize` GitHub (rejected — small community, bundler-coupled)](https://github.com/drwpow/vite-plugin-bundlesize)
- [Lighthouse CI configuration (resource-summary, complementary)](https://googlechrome.github.io/lighthouse-ci/docs/configuration.html)
- [web.dev — incorporate performance budgets into your build tools](https://web.dev/articles/incorporate-performance-budgets-into-your-build-tools)
- [awesome-bundle-size (curated list)](https://github.com/kristerkari/awesome-bundle-size)
