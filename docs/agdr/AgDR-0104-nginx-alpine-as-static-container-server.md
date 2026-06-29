---
id: AgDR-0104
timestamp: 2026-05-05T22:05:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: BSD-2-Clause
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/nginx/web.conf
    sha256: 6db3fd818137d9d44d89ea7ca049c73e6c60d598fc04eff8da6d4da4d44effe9
---

# Nginx alpine as the in-container static asset server

> In the context of a Vite SPA paved-road served from a container, where nginx:alpine is de-facto static-file server with minimal footprint, I decided nginx:alpine as the in-container static asset server, to achieve minimal attack surface and ecosystem familiarity, accepting nginx's config-file verbosity.

## Context

- The frontend is a Vite SPA ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)) built into a `dist/` folder that needs to be served from a Docker container behind the edge reverse proxy ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)).
- **OLS in production**: Nginx 1.29-alpine inside the frontend container serves Vite-built `dist/` (multi-stage Docker build). line 188.
- **Industry-canonical Vite production-Dockerfile pattern**: every major Vite tutorial in 2025-2026 uses `FROM nginx:alpine` as the runtime stage (Innokrea, Docker official React guide, OneUptime, Sliplane). Pull-count signal: nginx official Docker image has 1B+ pulls / ~19M weekly; caddy ~1.1M weekly (17×).
- **Image and RAM footprint inside the container**:
 - `nginx:alpine` ~10-23 MB compressed, idle ~6 MB RAM
 - `caddy:alpine` ~40-76 MB compressed, idle ~28 MB RAM
 - ~3× difference, compounds across replicas across 5-10 SaaS projects
- **CVE / Alpine surface**: a current CVE-2026-22184 (zlib, CVSS 9.8) affects both `nginx:alpine` and `caddy:alpine` because both share the same Alpine base — not a discriminator between them at the container level.
- The edge layer (Caddy, [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) handles the cognitively-heavy work (TLS, routing, observability, HTTP/3) — the in-container web server is reduced to "serve `dist/` with SPA fallback", a problem Nginx solved 20 years ago.
- **Container reload semantics are not a concern**: containers are immutable and replaced on deploy, never reloaded in place — the long-lived-connection-on-reload caveat that affects Caddy at the edge does not apply inside the static container.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Nginx alpine** | Canonical Vite Dockerfile pattern (17× more Docker Hub pulls); ~10-23 MB image, ~6 MB idle RAM; SPA fallback (`try_files $uri $uri/ /index.html`) is a copy-paste from any Vite tutorial; OLS continuity validated in prod; ~5x lower RAM than Caddy in container | Different syntax from edge Caddy (mitigated: the in-container nginx config is a fixed ~15-line copy-paste, not recurring learning) |
| Caddy alpine (everywhere) | One mental model, one syntax across edge + container | ~3× image size and ~5× RAM per replica vs nginx alpine; capabilities Caddy brings (auto-TLS, on-demand TLS, Prometheus, HTTP/3) are wasted inside an internal container behind Caddy edge — pays the cost without using the value |
| Static binary (e.g. `darkhttpd`, `serve`) | Smallest possible footprint | Less battle-tested for SPA fallback patterns; smaller community; SPA-fallback / cache-control / brotli usually require switching to Nginx anyway |
| Bun's built-in static serve | Single-binary static server | Bun is not our package manager ([AgDR-0019](AgDR-0019-pnpm-as-package-manager.md) chose pnpm) and brings the entire Bun runtime (~70 MB image) for serving static files — far higher footprint than nginx alpine for no operational gain |
| No container, serve from edge directly (Caddy mounts `dist/`) | Removes one container from the topology | Couples build artifact to the edge container; breaks the canonical "each container is self-contained" Docker pattern; harder to deploy frontend independently |

## Decision

Chosen: **Nginx alpine as the in-container static asset server**, because (1) **the canonical Vite production-Dockerfile pattern uses `nginx:alpine`** in every tutorial in 2025-2026, with 17× the Docker Hub pulls of the caddy alpine image — copy-pasteable, AI-agent-fluent, and battle-tested; (2) **the image and RAM footprint** is materially smaller (~3× image, ~5× RAM) than the alternatives, compounding across 5-10 SaaS projects multiplied by replicas; (3) **the in-container web server's job is reduced to "serve `dist/` with SPA fallback"** — the cognitively-heavy work (TLS, routing, observability) is already owned by the edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)), so paying for Caddy's capabilities inside the container is buying value that is not used; (4) **OLS continuity** validates the exact pattern in production (Nginx 1.29-alpine in the frontend container); (5) **the "two syntaxes" cognitive cost is overstated** because the in-container nginx config is a fixed ~15-line snippet (Vite SPA fallback + gzip + cache-control headers) that gets copy-pasted unchanged across all paved-road frontend projects — it is not a recurring learning surface; (6) **container reload caveats do not apply** here — containers are replaced on deploy, never reloaded in place.

## Consequences

- **All paved-road frontend Docker containers use `nginx:alpine`** as the runtime stage in their multi-stage Dockerfile.
- **Multi-stage build pattern**: build stage (Node LTS image, runs `pnpm install` + `pnpm run build`) → runtime stage (`nginx:alpine` with `dist/` copied into the served folder).
- **Detailed Nginx config** (SPA fallback `try_files $uri $uri/ /index.html`, gzip / brotli, immutable cache-control headers per Vite output convention, security headers) **follows official Nginx documentation and the canonical Vite Dockerfile examples** at implementation time — not hardcoded in this AgDR.
- **In-container Nginx does NOT terminate TLS**, does NOT handle ACME, does NOT serve metrics — those concerns belong to the edge layer ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)).
- **Container ports**: the container exposes HTTP only (typically port 80 internally); Caddy edge proxies to it over the Docker network.
- **Backend and monitoring containers** do not embed Nginx — they bind their HTTP port directly. This AgDR is about the **frontend SPA static container only**.
- **Re-evaluation triggers** for switching the in-container server (per project or paved-road wide):
 - The "single tool" appeal of using Caddy everywhere becomes decisive (e.g. team strongly values syntax consistency and accepts the ~3× footprint)
 - Nginx ships a regression that breaks the canonical SPA-serve pattern
 - A new contender emerges with materially better fit (lower footprint AND larger ecosystem AND Vite-canonical pattern)
- **Migration path** if superseded later: switching to Caddy in container is a Dockerfile + 5-line Caddyfile change — bounded, per-project, no domain rewrite needed.

## Baseline & Deviations

**Baseline:** [Nginx official Docker image documentation](https://hub.docker.com/_/nginx) + [Vite — Static asset handling / production build](https://vite.dev/guide/static-deploy) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514124020/https://hub.docker.com/_/nginx
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Base image** = `nginx:alpine` per the canonical Vite production-Dockerfile pattern documented across vendor and community references (Docker official React guide, Vite static-deploy docs).
- **Multi-stage build** = build stage (Node LTS image) → runtime stage (`nginx:alpine` with `dist/` copied into the served folder), the official pattern shown in vendor tutorials.
- **SPA fallback config** = `try_files $uri $uri/ /index.html` directive, the canonical Nginx snippet for client-side routing SPAs documented in both Vite and Nginx ecosystems.
- **Container responsibilities** = serve `dist/` only; TLS/ACME/observability explicitly NOT handled at this layer (offloaded to the edge reverse proxy per [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)), consistent with the vendor pattern of layered web server roles.
- **Port exposure** = HTTP only on the internal Docker network; matches the default `nginx:alpine` image configuration.

## Artifacts

- This AgDR
- Nginx official site: <https://nginx.org>
- Nginx official Docker image: <https://hub.docker.com/_/nginx>
- Caddy official Docker image (alternative considered): <https://hub.docker.com/_/caddy>
- OLS reference: OLS (line 188 — Nginx 1.29-alpine in the frontend container, multi-stage)
- Canonical Vite Dockerfile examples used:
 - <https://www.innokrea.com/dockerizing-the-frontend-do-it-right-with-react-js-vite/>
 - <https://www.docker.com/blog/how-to-dockerize-react-app/>
- Footprint comparison source: <https://www.techplained.com/caddy-vs-nginx>
- Edge reverse proxy (companion decision): [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)
