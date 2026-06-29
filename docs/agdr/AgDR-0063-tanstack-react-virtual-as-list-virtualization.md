---
id: AgDR-0063
timestamp: 2026-05-12T16:30:00Z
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
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# @tanstack/react-virtual as the canonical list virtualization library

> In the context of a React 19 paved-road needing list virtualization for long lists, where @tanstack/react-virtual is TanStack-ecosystem virtualization library, I decided @tanstack/react-virtual as list virtualization, to achieve TanStack-stack cohesion and headless flexibility, accepting manual layout responsibility.

## Context

- Long lists are a load-bearing UI primitive in B2B SaaS production-grade contexts: admin dashboards, log/event viewers, message threads, paginated tables, search results, audit history. Rendering 1000+ DOM nodes per list kills paint + memory.
- React's reconciliation has no built-in windowing; virtualization is a library-level concern.
- The paved road is React 19 + TS-strict + shadcn (headless primitives), which biases toward libraries with headless / hook-first APIs over component-based libraries that ship their own markup.
- OLS reference inventory line 41) confirms `@tanstack/react-virtual ^3.13.24` already used in production at the reference project — adopting it here is also OLS-continuity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@tanstack/react-virtual` v3** | 14.4M weekly npm DL (May 2026); 7 npm maintainers incl. tkdodo (co-maintainer of TanStack Query AgDR-0049); headless `useVirtualizer` hook drops into any shadcn primitive; 5.4 KB gzipped; React 19 declared in peerDeps; same family as already-adopted TanStack Query (0 new McKinley boundary token); MIT; Supabase Studio production adopter | 1 transitive runtime dep (`@tanstack/virtual-core`); fewer stars than react-window (6.9k vs 17.2k) — newer name in space |
| `react-window` (v2) | 17.2k GitHub stars (older incumbent); 6.1M weekly DL; zero runtime deps; component-based `<List>`/`<Grid>` may feel familiar to teams from `react-virtualized` past; React 19 declared in peerDeps; MIT | **Solo maintainer** (Brian Vaughn) — bus factor 1, real risk for production paved road; v1→v2 from-scratch TS rewrite still maturing — most public code references v1.8.x; component-based API forces opinionated markup conflicting with shadcn headless idiom; no published TanStack-tier B2B SaaS adopter at our slice |
| `react-virtualized` (original) | Maximum mindshare from 2017-2020 era | Explicitly retired by its own author in favor of `react-window` or `@tanstack/react-virtual`; not a real candidate |
| Native CSS `content-visibility: auto` + `contain-intrinsic-size` only | Zero dep; modern browser primitive | Doesn't address infinite scroll / dynamic measurement / scroll-to-index / sticky headers — orthogonal optimization, not a virtualization substitute |
| Build bespoke virtualization wrapper | Tailored fit | Re-invents a solved problem; ships new bugs; non-boring per McKinley |

## Decision

Chosen: **`@tanstack/react-virtual` v3**, because (1) the **bus factor difference is decisive** for a B2B SaaS production-grade paved road — 7 npm maintainers vs 1 (Brian Vaughn solo); (2) **family fit with AgDR-0049** TanStack Query means 0 new McKinley innovation tokens spent (same maintainer mental model — tkdodo co-maintains both — same release cadence, same DevTools posture); (3) **headless API matches shadcn/ui's idiom** (AgDR-0047) — `useVirtualizer` returns measurements and the consumer renders cells via existing shadcn primitives (`Table`, `Command`, `ScrollArea`) without restyling friction; (4) **direct production evidence at our tier** — Supabase Studio's `VirtualizedTable.tsx` (verified May 2026) imports `useVirtualizer` from `@tanstack/react-virtual` and pins `^3.13.12` in `apps/studio/package.json`, demonstrating the exact React + shadcn-adjacent + TS-strict combination ships in production at a comparable B2B SaaS; (5) **adoption velocity** — 2.4× the weekly npm downloads vs react-window (14.4M vs 6.1M as of May 2026) and growing, indicating it is what newer React 19 + TS codebases reach for; (6) **OLS-continuity** — the reference project already uses `^3.13.24` in production. 0 McKinley innovation tokens spent (within React + TanStack family boundaries already committed).

## Consequences

- All new long-list / virtualized-grid UI MUST use `@tanstack/react-virtual` — no parallel adoption of `react-window` / `react-virtualized` / `virtua` / bespoke wrappers without superseding this AgDR.
- The `useVirtualizer` hook is paired with shadcn primitives at the cell level — consumers render `<TableRow>`, `<CommandItem>`, etc., never raw `<div>` styled inline.
- WCAG 2.2 AA (AgDR-0141) MUST be respected — virtualized lists require `role="listbox"` / `role="grid"` + `aria-rowcount` / `aria-colcount` patterns. axe-core CI (AgDR-0118) catches violations.
- Dynamic row heights are handled via `measureElement` per the library's documented API; no bespoke ResizeObserver wrappers.
- Trip wire to **re-evaluate** if (a) `@tanstack/react-virtual` releases a v4 with breaking API churn beyond mechanical migration cost, OR (b) Tanner Linsley / TanStack family adopts a non-OSS posture (governance change), OR (c) a paved-road project encounters a perf ceiling (>100k items, multi-pane virtualization, virtualized canvas-overlays) that the lib's headless model genuinely cannot express.
- `content-visibility: auto` + `contain-intrinsic-size` remain available for **non-virtualized** long-but-bounded sections (FAQ pages, doc pages with many sections) where windowing is overkill — orthogonal optimization, not a replacement.

### Anti-patterns explicitly forbidden

- Mixing virtualization libraries within the same app (drift, bundle bloat, maintenance burden).
- Re-implementing `useVirtualizer` semantics ("just a tiny wrapper") — single source of truth must be the library.
- Component-based virtualization wrappers that hide the headless API from consumers (defeats the shadcn idiom alignment).
- Skipping `measureElement` for dynamic row heights — assuming fixed-height when variable produces broken UX and a11y violations.

## Baseline & Deviations

**Baseline:** [TanStack Virtual official documentation (tanstack.com/virtual/latest)](https://tanstack.com/virtual/latest) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512163950/https://tanstack.com/virtual/latest
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- Headless `useVirtualizer` API adopted as documented (per [Introduction](https://tanstack.com/virtual/latest/docs/introduction))
- `measureElement` used for dynamic row heights as recommended in the [dynamic-rows example](https://tanstack.com/virtual/latest/docs/framework/react/examples/dynamic)
- React 19 peer dep range respected (per [package.json peerDependencies](https://www.npmjs.com/package/@tanstack/react-virtual))

## Artifacts

- [@tanstack/react-virtual on npm](https://www.npmjs.com/package/@tanstack/react-virtual) — registry page, maintainers list, version history
- [TanStack/virtual GitHub repository](https://github.com/TanStack/virtual) — source, issue tracker, release cadence
- [TanStack Virtual official documentation](https://tanstack.com/virtual/latest) — API reference, examples
- [bundlephobia size report for @tanstack/react-virtual](https://bundlephobia.com/package/@tanstack/react-virtual) — 5.4 KB gzipped, 1 runtime dep
- [Supabase Studio VirtualizedTable.tsx (production adopter, verified May 2026)](https://github.com/supabase/supabase/blob/master/apps/studio/components/ui/VirtualizedTable.tsx)
- [Supabase Studio package.json pinning `^3.13.12`](https://github.com/supabase/supabase/blob/master/apps/studio/package.json)
- [react-window on npm (rejected alternative)](https://www.npmjs.com/package/react-window)
- [react-window GitHub repository (rejected alternative)](https://github.com/bvaughn/react-window)
- [npm downloads API endpoint used for weekly DL comparison](https://api.npmjs.org/downloads/point/last-week/@tanstack/react-virtual)
- Sister AgDR: [AgDR-0049 TanStack Query as server state library](AgDR-0049-tanstack-query-as-server-state-library.md) — same maintainer family
- Sister AgDR: [AgDR-0047 shadcn/ui + Base UI as component pattern](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) — headless idiom alignment
- Sister AgDR: [AgDR-0141 WCAG 2.2 AA accessibility target](AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md) — a11y constraints on virtualized lists
- OLS reference: line 41 — `@tanstack/react-virtual ^3.13.24` in OLS production
