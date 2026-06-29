---
id: AgDR-0024
timestamp: 2026-05-05T14:00:00Z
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

# Vite as the frontend bundler

> In the context of a paved-road on React + TypeScript + pnpm, I decided Vite as the frontend bundler, to achieve OLS continuity and React-bundling incumbent in 2026, accepting Vite's plugin-ecosystem learning curve.

## Context

- React is fixed by [AgDR-0041](AgDR-0041-react-as-frontend-framework.md); the bundler must support React Fast Refresh natively to be viable.
- pnpm is the package manager ([AgDR-0019](AgDR-0019-pnpm-as-package-manager.md)); the recommended 2026 pattern across multiple sources is "pnpm + Vite together" (pnpm for PM, Vite for build), not "Bun bundler instead of Vite".
- Vite 8 shipped March 12, 2026, replacing the previous esbuild-in-dev + Rollup-in-prod pipeline with a single Rust-based bundler called Rolldown (developed by VoidZero, founded by Vite's creator Evan You). Real-world build times drop 10-30x; e.g. Beehiiv reported a production build going from ~240s to ~86s.
- OLS already runs `vite ^8.0.0` with `@vitejs/plugin-react`, manual vendor chunks, and a dev server proxy — i.e., the working Vite 8 setup is already validated in the reference project.
- Latest stable major as of May 2026 is **Vite 8**; no Vite 9 announced. Version-pin convention follows the official Vite documentation and the existing OLS pattern (semver caret).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Vite (v8 / Rolldown)** | Framework-agnostic; React Fast Refresh; ~800 plugins; Rolldown-unified Rust pipeline (10-30x prod speedup vs Vite 7); already in OLS; "best 2026 default" per multiple sources | Smaller HMR edge vs Turbopack on leaf-component edits in very large Next.js apps |
| Turbopack (Vercel) | Fastest HMR for leaf-component edits | **Next.js-only** in mid-2026 — no standalone CLI, no adapter for Vite/Remix/SvelteKit/vanilla React; ruled out unless we later pick Next.js as the meta-framework |
| Rspack (ByteDance) | Fastest cold start and production builds; webpack-compatible drop-in (configs, loaders, plugins) | Strength is "drop-in webpack replacement" — we are not migrating from webpack, so we'd be importing webpack-shaped configuration we don't have or want |
| Bun bundler | Zero-config; very fast for backend/CLI bundles; same binary as our PM | **No React Fast Refresh** — disqualifies it for React frontend dev; better suited to backend bundles (separate decision) |
| Webpack | Maturity, vast plugin set, very flexible | Slow vs Rust-based competitors; webpack 5 is in maintenance mode; nothing to gain over Vite for our use case |
| Parcel | Zero-config | Niche, smaller ecosystem, no compelling edge over Vite |

## Decision

Chosen: **Vite**, because (1) **React Fast Refresh requirement**: out of the Rust-fast options, only Vite (and Turbopack inside Next.js) supports React HMR — and we have not chosen Next.js, so Turbopack is unavailable; (2) **Vite 8 closes the speed gap**: Rolldown unifies the dev/prod pipeline into a single Rust bundler, delivering 10-30x faster production builds versus Vite 7 and bringing parity with esbuild/Bun bundler at large project sizes — the historical "Vite is fast in dev but slow in prod" critique no longer holds; (3) **OLS continuity**: the reference project runs `vite ^8.0.0` with the canonical React plugin set, so the paved road validates a working setup rather than forcing a migration; (4) **plugin ecosystem and framework agnosticism**: ~800 plugins and first-class support across React/Vue/Solid/Svelte gives the paved road room to evolve without a bundler swap; (5) **the "pnpm + Vite" pattern is the explicit 2026 recommendation** — choosing pnpm as PM ([AgDR-0019](AgDR-0019-pnpm-as-package-manager.md)) does not push us toward the Bun bundler; the convergent guidance is to keep Vite as the build tool.

## Consequences

- All paved-road frontend projects use Vite. Current default major is Vite 8 with Rolldown. The version pin follows the official Vite documentation and the OLS convention — default to a semver caret on the current stable major (`vite: ^8.x`), tracking minor and patch updates automatically.
- Frontend dev server, HMR, plugin pipeline, and production build all go through the same Vite + Rolldown stack — no separate prod toolchain to maintain.
- The React Fast Refresh setup uses `@vitejs/plugin-react` (the canonical Vite React plugin), matching OLS.
- This AgDR scopes the **frontend** bundler only. Backend bundling (if applicable, e.g. for a Node-shaped backend output, a CLI binary, or a Workers deploy) is **deferred to a separate AgDR** — Bun bundler is a strong candidate there but the decision depends on the runtime AgDR coming next.
- If a future AgDR picks Next.js as the React meta-framework, the Turbopack option re-opens for that specific case and may be revisited; a non-Next.js path (Vite SPA, Remix on Vite, TanStack Start) keeps Vite the default.
- The Rust toolchain underlying Vite (Rolldown + Oxc) is now part of the dependency surface; tooling failures there must be debugged as Rust binaries, not Node modules.

## Baseline & Deviations

**Baseline:** [Vite documentation (vite.dev)](https://vite.dev/guide/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514174337/https://vite.dev/guide/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Version baseline:** Vite 8.x current stable major (Rolldown-powered) per vite.dev "Announcing Vite 8" (2026-03-12); semver caret pin (`vite: ^8.x`) per vite.dev "Migration from v7" guidance.
- **React plugin:** `@vitejs/plugin-react` as the canonical React integration per vite.dev "Plugins" reference (delivers React Fast Refresh).
- **Build target:** `vite build` for production, `vite preview` for CI E2E (per vite.dev "Static Deploy" guide) — used by [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md).
- **Scope:** Frontend-only bundler per Vite's documented scope (no backend bundling claims).

## Artifacts

- This AgDR
- Vite official site: <https://vite.dev>
- Vite 8 announcement (12 March 2026): <https://vite.dev/blog/announcing-vite8>
- Rolldown: <https://rolldown.rs>
- OLS reference: OLS (line 25, "Vite ^8.0.0 — bundler / dev server")
- Comparative benchmarks and guidance:
 - <https://www.pkgpulse.com/guides/rolldown-vs-esbuild-rust-bundler-2026>
 - <https://www.pkgpulse.com/guides/bun-vs-vite-2026>
 - <https://www.kunalganglani.com/blog/vite-turbopack-rspack-benchmark>
