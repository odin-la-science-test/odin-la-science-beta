---
id: AgDR-0044
timestamp: 2026-05-05T16:05:00Z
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
    config: package.json
---

# React Router 7 in client mode as the router

> In the context of a SPA-only React paved-road, I decided React Router 7 client-mode as router, to achieve OLS continuity and the React-ecosystem dominant routing standard, accepting React Router's churn between versions.

## Context

- The rendering mode is fixed by [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) — SPA-only, no meta-framework. This AgDR picks the client-side router that operates inside that SPA.
- React Router 7 (released late 2024) merged the Remix framework into React Router and now has two distinct modes: **client mode** (`createBrowserRouter`, classic SPA routing) and **framework mode** (Remix-style SSR/SSG with file-based routing). This AgDR adopts client mode only — framework mode is excluded by [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md).
- OLS runs `react-router ^7.14.1` with `createBrowserRouter` — the exact pattern this AgDR validates.
- 2026 ecosystem alternatives: TanStack Router (TypeScript-first, type-safe routes, smaller ecosystem); Wouter (~2 KB, minimalist); plain React `useState` for the smallest apps. None match React Router's ecosystem depth for a multi-route SaaS.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **React Router 7 in client mode (`createBrowserRouter`)** | OLS continuity (validated in prod); largest router ecosystem; Remix-into-RR7 unification consolidates the community; first-class `loader` / `action` patterns for client-side data colocation; mature, well-documented; AI-agent fluency strongest of any router | Slightly heavier than minimalist routers; `loader` / `action` patterns can feel framework-mode-ish even in client mode |
| TanStack Router | TypeScript-first; fully type-safe routes (params, search params, loaders); generated route tree at build time; modern 2026 design | Smaller ecosystem; OLS has no TanStack Router precedent; switching cost without a decisive benefit at our scale |
| Wouter | ~2 KB minimalist; hooks-based API | Too minimal for a multi-route SaaS with nested layouts, loaders, error boundaries; ecosystem near-nonexistent |
| No router (single-page app, `useState` driving views) | Zero dependency | Unmaintainable past 3-5 views; obviously inadequate for a SaaS paved road |
| React Router 7 in framework mode | Same router as our chosen one, with SSR/SSG | Excluded by [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) (SPA-only); would require superseding both AgDRs |

## Decision

Chosen: **React Router 7 in client mode via `createBrowserRouter`**, because (1) **OLS continuity** is validated in production with the canonical pattern (`createBrowserRouter`, nested routes, client-side loaders); (2) **ecosystem depth** is the largest of any React router — Stack Overflow answers, examples, plugins, and AI-agent training data all favor RR7; (3) **the Remix-into-React-Router unification** in late 2024 consolidated what was previously two competing communities into one, reducing the future risk of community fragmentation; (4) **client-side `loader` / `action` patterns** give us data-fetching colocation without forcing the framework-mode mental model — best of both worlds for SPA; (5) **superseding to TanStack Router stays cheap** if a specific project values its compile-time route type safety enough to justify the migration; (6) **superseding to RR7 framework mode** is the natural path if a specific project decides it needs SSR — the router itself stays the same, only the mode changes alongside [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md).

## Consequences

- All paved-road frontend projects use **React Router 7** in client mode via `createBrowserRouter`.
- Routes are declared via the `createBrowserRouter` API (not `<BrowserRouter>` JSX wrapper) to enable data routing (loaders, actions, error boundaries).
- **Client-side `loader` / `action` patterns** are encouraged for data-fetching colocation; they remain client-side (not the framework-mode server loaders).
- **No file-based routing** at the paved-road level — routes are explicitly declared in code (file-based is a framework-mode feature, out of scope per [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)).
- **Lazy loading routes** via React's `lazy` + `Suspense` is the paved-road default for code-splitting.
- **Re-evaluation triggers** for superseding:
 - A specific project surfaces a clear DX win from TanStack Router's compile-time route type safety
 - A specific project decides it needs SSR/SSG (then both [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) and this AgDR are superseded toward TanStack Start or RR7 framework mode)
 - The React Router project is sunset or a community fork dominates (low probability given the recent Remix merge)
- **Migration path** if superseded: client-side `loader` / `action` patterns map relatively cleanly to TanStack Router's loader API or to RR7 framework mode's server loaders — the data-flow shape is preserved.

## Baseline & Deviations

**Baseline:** [React Router 7 documentation — Modes & Routing](https://reactrouter.com/start/modes) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260508151109/https://reactrouter.com/start/modes
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Mode selection:** Client mode (`createBrowserRouter`) per reactrouter.com "Modes" — framework mode explicitly out of scope per [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md).
- **Router API:** `createBrowserRouter` (the data-router API) per reactrouter.com "Data APIs" reference, not the legacy `<BrowserRouter>` JSX wrapper — enables `loader` / `action` / `errorElement`.
- **Code splitting:** React's `lazy` + `<Suspense>` per reactrouter.com "Code Splitting" guidance; no file-based routing (framework-mode feature).
- **Data colocation:** Client-side `loader` / `action` pattern per reactrouter.com "Data Loading" / "Data Mutations" docs.

## Artifacts

- This AgDR
- React Router official site: <https://reactrouter.com>
- React Router 7 modes (client / framework): <https://reactrouter.com/start/modes>
- TanStack Router (deferred alternative): <https://tanstack.com/router>
- OLS reference: OLS (line 28 — `react-router ^7.14.1`, `createBrowserRouter` mode)
