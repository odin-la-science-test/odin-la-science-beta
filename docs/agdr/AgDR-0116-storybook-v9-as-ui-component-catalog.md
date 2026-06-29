---
id: AgDR-0116
timestamp: 2026-05-09T15:30:00Z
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
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/storybook-v9-as-ui-component-catalog.md
---

# Storybook v10 as the canonical UI component catalog (`@storybook/react-vite`, self-hosted, Chromatic SaaS rejected)

> In the context of a React 19 + Vite paved-road needing a UI component catalog, where Storybook v10 with @storybook/react-vite is component catalog with self-hosted deployment support, I decided Storybook v10 self-hosted as UI component catalog, to achieve component documentation plus visual regression testing surface, accepting Storybook's resource footprint.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Storybook v10 (`@storybook/react-vite`, self-hosted)** | MIT; industry-default ~84k★; v9+ leaner bundle (essentials folded into core); Vitest-based testing built-in (interaction + a11y + coverage + VRT via Playwright); first-class Vite + React 19; shadcn/ui integration documented; rich addon ecosystem; 0 tokens | Heavier install / cold-start than Ladle; addon-version churn at majors |
| Ladle (Uber, MIT) | Fast Vite-native; SWC compiler; Uber-internal pedigree | No MDX docs; no a11y/interaction addons; scoped to "fast playground only"; ~25× lower download volume than Storybook |
| Histoire (MIT) | Vite-native; clean UX | Vue/Svelte-first; React not supported per discussion #752 |
| react-cosmos v7 (MIT) | Active; React 19 OK; lightweight | Smaller community; no shadcn-specific integration guides; niche |
| StoryLite (MIT) | Tiny ~36 KB | Early-stage; not production-grade |
| Chromatic SaaS | Managed VRT cloud library; Storybook-native | Paid clash AgDR-0003; deferred to separate future VRT AgDR |
| No catalog (write components inline in scenes) | Maximum simplicity | Loses anti-DRY discoverability layer per AgDR-0154 |

## Decision

Adopt **Storybook v10** (`@storybook/react-vite`, self-hosted) as the canonical UI component catalog, **because**:

1. It is the industry-default catalog tool for React in 2026 (~84k★, ~25× download gap over closest alternative) — boring choice per McKinley framework.
2. v10's Vitest-based testing is natively aligned with the existing AgDR-0112 Vitest + AgDR-0115 Playwright stack — no new test runtime introduced.
3. `@storybook/react-vite` is first-class and aligns with AgDR-0024 Vite + AgDR-0041 React 19 + AgDR-0047 shadcn/ui (documented integration via lloydrichards registry).
4. The catalog is the discoverability layer that operationalises AgDR-0154 DRY discipline at the UI level — devs and AI agents check the catalog before recreating a component.
5. Self-hosted free deployment satisfies AgDR-0003; Chromatic SaaS is rejected as the default and deferred to a future VRT AgDR.

Operational configuration (port, story glob, build target, theme decorator wiring, MDX docs structure, scene-local vs shared `.stories` placement) belongs in `.storybook/` and is **out of scope for this AgDR** — operational tuning, not architectural decision.

## Consequences

### Scope boundary

This AgDR selects **the catalog tool only**. Two related decisions are explicitly **deferred** to their own future AgDRs:

- **Visual regression testing tool** (Storybook test-runner + Playwright snapshots vs Lost Pixel vs Chromatic vs alternatives) — Storybook v10 ships a path via test-runner + Playwright but the *decision* to adopt VRT and which flavour is a separate AgDR.
- **Accessibility automation in CI** — the Storybook `addon-a11y` covers stories in isolation; full-page E2E a11y (e.g., `@axe-core/playwright`) is a separate concern and a separate AgDR.

### Addon baseline

Storybook v9+ folded the former "essentials" (controls, actions, viewport, backgrounds, toolbars) **and** interactions into **core** — `@storybook/addon-essentials` and `@storybook/addon-interactions` no longer exist as separate packages. The v10 baseline is therefore the **framework only** (`@storybook/react-vite`); optional add-on packages a project may install:

- `@storybook/addon-a11y` (axe-core in the Storybook UI for per-story scans)
- `@storybook/addon-docs` (MDX / autodocs)
- `@storybook/addon-vitest` (Vitest-based component testing — the `@storybook/test-runner` successor; the VRT layer per AgDR-0117)

Exact add-on selection + config is operational tuning (`.storybook/`) and may change without a new AgDR.

### Story-file placement (aligned with AgDR-0046 scenes pattern)

`.stories.tsx` files co-locate with their components: `apps/web/src/components/ui/*.stories.tsx` for shadcn primitives, `apps/web/src/scenes/**/components/*.stories.tsx` for scene-local components. Shared cross-scene components live under the scenes-pattern shared root per AgDR-0046. Detailed glob configuration is operational (`.storybook/main.ts`).

### Trip wires documented

- **Reopen if Ladle adds MDX docs + a11y + interaction-test addons** AND Storybook cold-start becomes a daily DX blocker for the team.
- **Reopen if Storybook maintenance lapses materially** (>6 months between minor releases on the React-Vite framework path).
- **Reopen Chromatic SaaS** if team scales past the point where self-hosted VRT maintenance time exceeds Chromatic seat cost (revisit jointly with the future VRT AgDR).
- **Reopen story-file placement convention** if the scenes-pattern proves to fight against Storybook's auto-glob expectations in practice.

### Token budget

McKinley innovation tokens spent: **0**. Storybook is the industry-default catalog tool for React in 2026; Vite + React 19 + shadcn/ui integration paths are documented and stable; Vitest + Playwright underlying test runtimes are already committed (AgDR-0112, AgDR-0115).

## Baseline & Deviations

**Baseline:** [Storybook v10 (`@storybook/react-vite`)](https://storybook.js.org/docs/get-started/frameworks/react-vite) — **Accessed:** 2026-05-26
**Archived:** https://web.archive.org/web/20260404203614/https://storybook.js.org/docs/get-started/frameworks/react-vite
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Framework adoption as-is:** `@storybook/react-vite` first-class framework used as documented — no fork, no custom builder, no Webpack fallback.
- **Vitest-based testing:** v10's Vitest-based component testing + Playwright-based visual testing path adopted as documented; aligns natively with AgDR-0112 (Vitest) + AgDR-0115 (Playwright).
- **Core-merged add-ons:** essentials + interactions are part of v10 core (no separate packages); the framework `@storybook/react-vite` is adopted as-is, optional add-ons (a11y/docs/vitest) installed per project.
- **Story-file convention:** `*.stories.tsx` co-location per the Storybook CSF (Component Story Format) docs.
- **Self-hosted deployment:** Static-build output `apps/web/storybook-static/` deployed self-hosted on review apps — Storybook's documented OSS deployment path (no Chromatic).
- **shadcn/ui integration:** Follows the documented lloydrichards/shadcn-storybook-registry and Polipo guide patterns — no proprietary integration layer.
- **License:** MIT, used as-is.

## Artifacts

- Storybook config root: `apps/web/.storybook/` (`main.ts`, `preview.ts`)
- Story files co-located: `apps/web/src/components/ui/*.stories.tsx`, `apps/web/src/scenes/**/components/*.stories.tsx`
- shadcn integration reference: lloydrichards/shadcn-storybook-registry
- Static build output: `apps/web/storybook-static/` (gitignored; deployed self-hosted on review apps when needed)
- Cross-references: visual-regression testing ([AgDR-0117](AgDR-0117-visual-regression-testing-storybook-test-runner-and-playwright-snapshots.md)) + a11y CI ([AgDR-0118](AgDR-0118-axe-core-playwright-as-e2e-accessibility-ci-tool.md)) build on Storybook test-runner + addon-a11y respectively

External sources:

- [Storybook 9 announcement (testing pivot, 48% leaner bundle)](https://storybook.js.org/blog/storybook-9/)
- [Storybook React-Vite framework documentation](https://storybook.js.org/docs/get-started/frameworks/react-vite)
- [Storybook v9 InfoQ release coverage (July 2025, historical)](https://www.infoq.com/news/2025/07/storybook-v9-released/)
- [`@storybook/react-vite` on npm (v10.4.x — peer-supports Vite 8 / React 19)](https://www.npmjs.com/package/@storybook/react-vite)
- [Ladle v3 release notes](https://ladle.dev/blog/ladle-v3/)
- [LogRocket — Ladle vs Storybook performance benchmark](https://blog.logrocket.com/ladle-storybook-performance-project-sizes/)
- [Histoire — React support discussion #752](https://github.com/histoire-dev/histoire/discussions/752)
- [react-cosmos v7 release](https://github.com/react-cosmos/react-cosmos/releases/tag/v7.0.0)
- [shadcn-storybook-registry (lloydrichards)](https://github.com/lloydrichards/shadcn-storybook-registry)
- [Polipo — How to use shadcn with Storybook (full guide)](https://www.polipo.io/blog/how-to-use-shadcn-with-storybook-full-guide)
- [Chromatic pricing (rejected as default)](https://www.chromatic.com/pricing)
