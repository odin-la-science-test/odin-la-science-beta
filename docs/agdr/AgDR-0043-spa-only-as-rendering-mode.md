---
id: AgDR-0043
timestamp: 2026-05-05T16:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/package.json
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# SPA-only as the rendering mode

> In the context of a Vite + React paved-road where OLS ships as a pure Vite SPA with no meta-framework, I decided to standardize SPA-only as the rendering mode, to achieve simplicity, OLS continuity, and decoupling from SSR/SSG complexity, accepting SEO trade-offs handled on demand.

## Context

- [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) picked Vite as the bundler but did not constrain the rendering mode — Vite supports SPA, SSR (via plugins or meta-frameworks), and pre-rendering. This AgDR closes that open question.
- OLS already ships as a Vite SPA (no meta-framework, no Node runtime for the frontend in production) — the reference project validates this stack.
- Most of the paved-road's SaaS surface is expected to live behind login (no SEO need); when a project needs public SEO (landing page, blog, docs), the path of least resistance is a **separate marketing site** (Astro SSG suggested) rather than reshaping the entire app around SSR.
- 2026 ecosystem: Next.js 16 is the mainstream meta-framework but uses Turbopack (incompatible with [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md)); TanStack Start is Vite-native and reached RC/v1 in 2026; React Router 7 framework mode is mature. None of them are needed for a SaaS-app-behind-login use case.
- This AgDR fixes the **rendering mode**. The choice of **router** is a separate decision tracked in [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **SPA-only (no meta-framework)** | Maximum simplicity (no SSR mental model); deploys to any static CDN (Cloudflare Pages, Netlify, S3+CloudFront, Caddy, nginx); backend completely independent; OLS continuity; no Node runtime needed for the frontend in production; cohesive with [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) | Weak SEO for public pages (mitigated by separate marketing site if needed); slower initial paint (LCP) than SSR — non-issue for app-behind-login; no RSC / server actions / streaming |
| TanStack Start (SSR/SSG, Vite-native) | Vite-native (cohesive with [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md)); end-to-end type safety; SPA + SSR + SSG per route; modern 2026 design | Adds full-stack complexity even for the 80% of pages that don't need it; ecosystem younger than Next.js; requires Node runtime in production for SSR routes |
| React Router framework mode (Remix lineage) | Vite-native; mature; SPA + SSR + SSG | Imposes the framework-mode mental model and Node runtime everywhere, even on routes that would be fine as pure SPA |
| Next.js 16 (SSR + ISR) | Largest meta-framework ecosystem; RSC-first; great Vercel integration | **Incompatible with [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md)** (uses Turbopack, not Vite) — choosing Next.js would require superseding the bundler decision; Vercel-shaped lock-in on Actions / middleware / ISR |
| Astro + React islands | Vite-native; great for content-heavy sites with islands of interactivity | MPA paradigm fits content sites, not application-shaped SaaS — better suited as the *separate marketing site* than as the SaaS app itself |

## Decision

Chosen: **SPA-only**, because (1) **simplicity wins for app-behind-login SaaS**: most paved-road projects host the SaaS app where users authenticate, with marketing/landing on a separate site or accepting light SEO — SSR adds complexity for zero user-visible benefit in this case; (2) **deployment is trivial and vendor-neutral**: a built SPA is just static files served by any CDN — no Node server, no Vercel-shaped Actions runtime, no edge function quirks; (3) **backend independence is preserved**: the backend (decided in [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md)) can evolve REST/GraphQL/tRPC/anything without coupling to a meta-framework's server-function model; (4) **OLS continuity validates the pattern in production**; (5) **future flexibility via supersede**: nothing prevents a specific paved-road project from superseding this AgDR locally if it has unique SSR/SSG needs (TanStack Start would be the natural target since it preserves Vite); (6) **the meta-framework path is genuine complexity, not a free upgrade**: SSR adds Node runtime, hydration mismatches, server-function security model, and a divergent dev-vs-prod surface — costs we accept paying only when the SEO/perf benefit is concretely justified.

## Consequences

- All paved-road frontend projects ship as **Vite SPA built to static assets**, served by any static CDN.
- **No Node runtime required for the frontend** itself in production; deployment targets are CDN-only.
- **Public marketing site / blog / docs are out of scope for the SaaS app**: when a project needs SEO-driven public content, the convention is a **separate Astro-based site** (or any SSG) — kept as a distinct repo or sub-project, not bolted onto the app as SSR pages.
- **No React Server Components, server actions, server-side streaming, or middleware** in the paved-road frontend by default — these are framework-mode features that require a meta-framework and are intentionally out of scope.
- **A specific project may supersede this AgDR** if its use case justifies SSR/SSG (e.g. content-heavy product, user-generated SEO pages). The natural supersede target is **TanStack Start** because it preserves [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) (Vite-native); Next.js would additionally require superseding the bundler AgDR.
- **The router** is a separate decision — see [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) (React Router 7 in client mode).
- npm scripts: `pnpm dev` runs `vite`, `pnpm build` runs `vite build`, `pnpm preview` runs `vite preview` (used in CI by [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md)).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Internal paved-road rendering-mode policy — no vendor or canonical spec defines "SPA vs SSR vs SSG" as a normative choice with a recommended baseline. Vite supports all three modes equally; React supports all three modes equally; the choice is a paved-road architectural posture (app-behind-login SaaS) decided cross-cuttingly, not an alignment-vs-deviation question against an upstream authority. Per-project supersede paths to TanStack Start or React Router framework mode are documented in the Consequences section.

## Artifacts

- This AgDR
- Vite official site: <https://vite.dev>
- TanStack Start (deferred meta-framework option): <https://tanstack.com/start>
- OLS reference: OLS (line 28 — Vite SPA in production)
- Comparison sources used:
 - <https://tanstack.com/start/latest/docs/framework/react/comparison>
 - <https://blog.platformatic.dev/react-ssr-framework-benchmark-tanstack-start-react-router-nextjs>
 - <https://designrevision.com/blog/vite-vs-nextjs>
