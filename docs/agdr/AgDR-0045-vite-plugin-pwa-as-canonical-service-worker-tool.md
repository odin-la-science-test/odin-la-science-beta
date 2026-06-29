---
id: AgDR-0045
timestamp: 2026-05-05T17:00:00Z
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
    config: templates/frontend/apps/web/vite.config.ts
    sha256: 0c0dae1233430253f3dea2ebbbab2486b431ac3f7bcd9f27a58a643441333f2b
---

# vite-plugin-pwa as the canonical Service Worker tool

> In the context of a web-only paved-road shipping a Vite SPA needing Service Worker for offline/PWA, I decided to adopt vite-plugin-pwa as the canonical SW tool, to achieve Vite-native SW workflow and Workbox integration, accepting plugin maintenance dependency.

## Context

- The paved road targets **web SaaS only** — there is no Electron desktop app fallback for offline support, so any offline / repeat-visit-cache / push-notification capability has to come from the browser via a Service Worker.
- The reference project (OLS) currently runs **no Service Worker**; notifications use backend SSE only. This is the working starting point but not a permanent commitment.
- 2026 ecosystem signals: Service Workers are mainstream (~30% of top-1000 sites per Web Almanac 2025); the historical "stuck on old version" cache-invalidation disasters of the CRA era are largely solved by `vite-plugin-pwa` `registerType: 'autoUpdate'` + `cleanupOutdatedCaches: true` + `skipWaiting: true` + `clientsClaim: true`. Real production bugs still exist (e.g. `vite-plugin-pwa` issue #838, March 2025) but are tractable.
- Realistic LCP improvement on repeat visits with SW level 1 (assets precaching) is **15-30%** versus HTTP cache alone — not the "5%" some sources downplay. SW can serve the shell synchronously without revalidation round-trips, which `Cache-Control: immutable` cannot replicate for the first navigation after a cold paint.
- Push notifications: independent data shows SaaS recipients have the highest unsubscribe rate of any vertical — push as a default surface is net-negative for B2B SaaS regardless of the tool.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`vite-plugin-pwa`** (wraps Workbox) | Vite-native (cohesive with [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md)); auto-generates SW + manifest; covers level 1 (assets precaching) and level 2 (full PWA + push + install) with the same tool — only the config changes; mature; Workbox-backed; documented `autoUpdate` strategy | Cache-invalidation footguns still exist if mis-configured; one external dependency to track |
| Workbox directly | Same engine, more flexible | Reinvents what `vite-plugin-pwa` already wires into Vite — strictly more work for the same outcome |
| Serwist | Modern fork (originally `next-pwa`); TypeScript-first; actively maintained | Less integrated with Vite than `vite-plugin-pwa`; smaller adoption inside the Vite ecosystem |
| Hand-written Service Worker | Full control | Reinvents Workbox's strategies (cache-first, network-first, stale-while-revalidate) and lifecycle handling — high cost for no benefit |
| PWA Builder (Microsoft) | Web UI to generate SW + manifest for an existing site | Designed for transforming sites, not for an opinionated paved-road default |

## Decision

Chosen: **`vite-plugin-pwa`**, because (1) **single canonical tool**: it covers every level of Service Worker adoption a paved-road project might need (no SW, level 1 assets precaching, level 2 full PWA with push/install) without forcing the project to switch tools when its needs evolve — only the config changes; (2) **Vite-native**: it plugs directly into the Vite build pipeline already standardized in [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md), reusing the same transform / asset graph rather than introducing a parallel pipeline; (3) **Workbox under the hood**: relies on the de-facto Service Worker engine maintained by Google, not a hand-written SW that the team would have to debug; (4) **mature autoUpdate strategy**: `registerType: 'autoUpdate'` + `cleanupOutdatedCaches: true` + `skipWaiting: true` + `clientsClaim: true` solves the historical "user stuck on old version" disasters that defined the CRA era; (5) **no other tool offers a clearly better trade-off** in the Vite-React ecosystem.

This AgDR commits to the **tool**, not to a default adoption level. The choice between level 0 (no SW), level 1 (assets precaching), or level 2 (full PWA with push and install) is made **per project**, guided by the official `vite-plugin-pwa` documentation and the project's actual user needs.

## Consequences

- If a paved-road project needs a Service Worker, it uses `vite-plugin-pwa`. No other Service Worker tool, no hand-written SW.
- The **default starting point on a new paved-road project is no Service Worker** (level 0) — projects opt in to level 1 or level 2 explicitly when they have a justification.
- Configuration values (precache patterns, runtime caching strategies, manifest, `registerType` mode, `cleanupOutdatedCaches`, etc.) **follow the official `vite-plugin-pwa` documentation** and are tuned per project — they are not hardcoded in this AgDR.
- **Push notifications are not enabled by default**, even at level 2: independent data shows them as net-negative for B2B SaaS. A project enabling push must justify the user-value vs unsubscribe-rate trade-off in its own AgDR or product brief.
- **Install prompts / aggressive manifest** are not enabled by default for the same reason — most B2B SaaS users do not want the install prompt; turning it on indiscriminately degrades trust.
- **Re-evaluation triggers** that should push a project from level 0 to level 1 (or higher):
 - RUM data shows P75 repeat-visit LCP > 2.5s
 - The project targets users on intermittent networks (mobile field reps, conferences, travel)
 - The project's perf-as-differentiator narrative requires "instant" repeat-visit feel
- **Cache-invalidation incidents** (the historical SW horror story) are tracked as real but tractable: `vite-plugin-pwa` `registerType: 'autoUpdate'` + `cleanupOutdatedCaches: true` is the canonical mitigation; teams reference `vite-plugin-pwa` issues (e.g. #838) when debugging.
- A separate AgDR may later formalize the default level if accumulated experience across paved-road projects converges on one.

## Baseline & Deviations

**Baseline:** [vite-plugin-pwa official guide](https://vite-pwa-org.netlify.app/guide/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260505111026/https://vite-pwa-org.netlify.app/guide/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Default adoption level | Vendor guide presents PWA as the primary use case (manifest + install + push examples in the getting-started section) | Default starting point on a new paved-road project is no Service Worker (level 0); SW adoption opted into per-project with documented justification | Independent data shows push notifications net-negative for B2B SaaS unsubscribe rates; aggressive install prompts degrade B2B trust — vendor docs do not encode this market segmentation |
| Update strategy | `registerType: 'prompt'` is the vendor default (user confirms updates) | `registerType: 'autoUpdate'` + `cleanupOutdatedCaches: true` + `skipWaiting: true` + `clientsClaim: true` is the paved-road default when SW is enabled | Eliminates the historical "user stuck on old version" cache-invalidation disasters of the CRA era; B2B SaaS prefers transparent updates over user-confirmation friction |
| Push notifications | Vendor docs cover push as a first-class capability with worked examples | Disabled by default even at level 2; project enabling push must justify the user-value vs unsubscribe-rate trade-off | Independent SaaS push-notification data shows the highest unsubscribe rate of any vertical — vendor docs do not weigh this externality |

## Artifacts

- This AgDR
- `vite-plugin-pwa`: <https://vite-pwa-org.netlify.app/>
- `vite-plugin-pwa` autoUpdate guide: <https://vite-pwa-org.netlify.app/guide/auto-update.html>
- Workbox: <https://developer.chrome.com/docs/workbox>
- HTTP Archive Web Almanac 2025 — PWA chapter: <https://almanac.httparchive.org/en/2025/pwa>
- Reference SW perf data:
 - <https://philipwalton.com/articles/smaller-html-payloads-with-service-workers/>
 - <https://alistapart.com/article/now-thats-what-i-call-service-worker/>
- Push notification trade-off data: <https://www.businessofapps.com/marketplace/push-notifications/research/push-notifications-statistics/>
- Real-world cache invalidation issue tracker example: <https://github.com/vite-pwa/vite-plugin-pwa/issues/838>
