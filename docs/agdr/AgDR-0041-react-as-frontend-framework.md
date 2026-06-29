---
id: AgDR-0041
timestamp: 2026-05-05T13:10:00Z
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
    config: templates/frontend/apps/web/package.json
    sha256: ed162f5f06e1b07333c50a9cb82c76d9c1b17f1ce04bc950702e81de4e800d33
---

# React as the frontend framework

> In the context of a paved-road on TypeScript strict, I decided to standardize React 19 as the frontend framework, to achieve OLS continuity and JS-ecosystem alignment, accepting React's well-known quirks.

## Context

- OLS already uses React 19 (`react ^19.2.5`, `react-dom`, `react-router ^7.14.1`) with an extensive React-centric stack documented in OLS.
- 2026 market data: React holds ~68% market share among frontend frameworks. React's npm downloads outpace Vue's by roughly 10:1; Svelte sits at ~2.7M weekly downloads, Solid at ~1.49M, Vue at ~8.7M.
- Developer-satisfaction surveys consistently put Solid (~91%) and Svelte (~90%) above React (~83%) and Vue (~77%) — but ecosystem and hiring pools follow market share, not satisfaction.
- The dominant component library used in OLS (Radix UI primitives + utility helpers, shadcn-style) is React-only.
- AI agents (including Claude Code) have orders of magnitude more React training data than any competitor framework.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| React | Largest ecosystem (~68% market share, ~80M weekly downloads); biggest hiring pool; native AI-agent fluency; shadcn/ui + Radix + huge React-only library set; already in OLS | Lower satisfaction score than Solid/Svelte; higher runtime overhead than compiled frameworks |
| Vue | Approachable DX; solid second ecosystem (~8.7M weekly); composition API matured | ~10x smaller ecosystem than React; AI-agent training thinner; component library landscape weaker for our shadcn-style needs |
| Svelte | Excellent DX and runtime perf via compilation; high satisfaction (~90%) | ~30x smaller ecosystem than React; smaller hiring pool; would force migration away from OLS's stack with no continuity payoff |
| Solid | Fine-grained reactivity, top satisfaction (~91%), JSX so React mental model partly transfers | Smallest ecosystem of the four (~1.5M weekly); minimal AI-agent training data; no shadcn-equivalent of comparable quality |

## Decision

Chosen: **React**, because (1) **ecosystem dominance**: the React-only library set we rely on (Radix UI primitives + shadcn-style components + TanStack Query + react-hook-form + react-router + react-i18next) has no equivalent on Solid/Svelte/Vue at this maturity; (2) **OLS continuity**: the reference project is React 19 with this exact stack, so the paved road validates and propagates a working set rather than forcing a migration; (3) **AI-agent fluency**: Claude Code (and every other AI coding agent) has more React training data than for all alternatives combined, which directly affects the velocity of the AI-led workflow this paved road is designed for; (4) **hiring**: a future open-sourcing or team expansion finds React talent trivially. The lower satisfaction score is a real but acceptable cost — what makes Solid/Svelte feel pleasant in isolation does not survive contact with the ecosystem gap.

## Consequences

- All paved-road frontends are React applications.
- React 19+ is the baseline; Server Components and the new Action APIs are available, no opt-in to legacy class-component patterns.
- The choice of meta-framework (Next.js vs Vite SPA vs Remix vs TanStack Start) is **deferred to a separate AgDR** — picking React does not lock that decision.
- The component-library convention (shadcn/ui on Radix primitives) and the styling system ([Tailwind CSS — AgDR-0042](AgDR-0042-tailwind-as-css-framework.md)) build on this React choice.
- Testing standardizes on React Testing Library + Vitest (separate AgDR if revisited) — both are React-shaped.
- The lower runtime perf vs compiled frameworks is mitigated by React 19 compiler and Server Components when applicable; below-the-fold perf optimizations remain possible without changing framework.

## Baseline & Deviations

**Baseline:** [React documentation (react.dev)](https://react.dev/learn) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514162619/https://react.dev/learn
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Version baseline:** React 19+ (latest stable major per react.dev), function components and Hooks only — no legacy class-component patterns.
- **APIs available:** React 19 Server Components and Action APIs are available per react.dev; usage gated by the rendering mode AgDR ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)).
- **Renderer:** `react-dom` per react.dev "Start a new React project" recommendations; not `react-native` or any custom renderer.
- **Strict Mode:** Use React StrictMode wrapper at the root in development (react.dev "StrictMode" reference) to surface deprecated patterns and double-invocation issues early.

## Artifacts

- This AgDR
- React official site: <https://react.dev>
- OLS stack reference: OLS (sections "Frontend - React stack" and lines 24–60)
- Market data sources (one tech-insider.org comparison purged 2026-06-12 — domain added to `fragments/citation-quality/ai-farm-denylist.txt` after the AgDR-0115 source audit; the body's market-share/satisfaction figures await re-verification against primary sources):
 - State of JS 2025 front-end frameworks results: <https://2025.stateofjs.com/en-US/libraries/front-end-frameworks/>
 - npm registry downloads API: <https://api.npmjs.org/downloads/point/last-week/react>, <https://api.npmjs.org/downloads/point/last-week/vue>
 - <https://www.frontendtools.tech/blog/best-frontend-frameworks-2025-comparison>
