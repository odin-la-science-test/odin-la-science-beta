---
id: AgDR-0103
timestamp: 2026-05-05T22:00:00Z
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
    config: templates/deploy/caddy/Caddyfile
    sha256: bbc1f993175e405bc8896c66e8027cd8dcb348a1df1eba62314edecef284c8a2
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-caddy-validate.sh
---

# Caddy as the edge reverse proxy

> In the context of a self-hosted OVH paved-road needing an edge reverse proxy with automatic TLS, simple Caddyfile, and dynamic config, I decided Caddy as the edge reverse proxy, to achieve automatic HTTPS, minimal config, and Go-binary simplicity, accepting Caddy's smaller community vs nginx.

## Context

- The deployment topology is **Docker Compose self-hosted**: edge layer in front, plus per-service containers (frontend, backend, monitoring tools, infra). The edge layer handles TLS termination + multi-domain routing + edge security; each container ideally exposes a minimal HTTP server (the in-container static serving is decided in [AgDR-0104](AgDR-0104-nginx-alpine-as-static-container-server.md)).
- **OLS in production**: Caddy at the edge handles `odinlascience.fr` + `staging.odinlascience.fr` + `glitchtip.odinlascience.fr` + `sonar.odinlascience.fr` + `grafana.odinlascience.fr` with automatic TLS, blocks `/metrics` from public, `request_body max_size 52mb`. line 187.
- **Caddy production references for B2B SaaS** (from caddyserver.com/sponsor): **Stripe** uses Caddy in production for many internal systems (payments-grade reference). **Hope Channel International** runs Caddy globally. These destroy the "Caddy is only for homelabs" objection.
- **`ngx_http_acme_module`** (Nginx's own ACME module) shipped Aug 2025 (v0.4.1 May 2026) but is officially "**preview**" with **no wildcard support**, no DNS-01, and 18 open issues — disqualifying for any future white-label / tenant-subdomain SaaS pattern.
- **Caddy unique features that matter for B2B SaaS**:
 - **On-demand TLS** (per-handshake cert provisioning) — the killer feature for white-label / custom-domain-per-tenant patterns that frequently arise in B2B
 - **Native Prometheus** auto-instrumentation (latency, TTFB, status, TLS handshake, upstream health)
 - **Structured JSON logs** via Zap (allocation-free, designed for high throughput)
 - **HTTP/3 (QUIC) by default** in the official image; Nginx requires custom builds
 - **Hot config reload via admin API**, equivalent to commercial Nginx Plus (free in Caddy)
- **Trade-off acknowledged**: at six-figure RPS, Nginx delivers ~18% more throughput on static; below that scale, the difference is negligible. Long-lived connections (WebSocket, SSE) are dropped on Caddy reload — known and designable around (blue-green deploy or terminating WS in the app tier behind Caddy).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Caddy** | Auto-TLS Let's Encrypt + ZeroSSL OOTB; on-demand TLS for tenant-domain SaaS; native Prometheus + JSON logs + HTTP/3 in default image; OLS continuity; Stripe + Hope Channel B2B production references; Caddyfile minimal (3 lines vs 15 Nginx for basic reverse proxy); zero-downtime config reload via admin API | Long-lived connection drop on reload (issue #5471 — designable around); ~18% lower raw throughput than Nginx at six-figure RPS; smaller hiring pool / Stack Overflow corpus; ~40 MB image vs ~10 MB nginx |
| Nginx | Industry default (~38% of all websites); largest ecosystem and hiring pool; battle-tested 20 years; ~18% higher throughput on static at six-figure RPS; smallest memory footprint | TLS automation requires `ngx_http_acme_module` (preview, no wildcards, no DNS-01) or external `certbot`; HTTP/3 requires custom build; Prometheus = separate exporter sidecar; no on-demand TLS; complex Caddyfile-equivalent config |
| Traefik | Native Docker labels, dashboard, dynamic discovery, K8s Ingress | Auto-discovery is vapor for our Docker Compose with 3-5 services; ~34% slower than Nginx; production B2B references mostly K8s shops |
| HAProxy | Top-tier load balancing, performance | Pure load balancer — not a full web server; overkill for our scale |
| Apache | Legacy | Slow, dated, no upside |

## Decision

Chosen: **Caddy as the edge reverse proxy**, because (1) **the `nginx-acme` module is not yet ready for B2B SaaS**: official "preview" status with no wildcard support disqualifies "Nginx everywhere" for a paved road that may seed white-label or tenant-subdomain products within 5 years — Caddy at edge avoids that lock-out today; (2) **Caddy at edge has decisive B2B production references** (Stripe payments-grade) and bundles four operational primitives (auto-TLS, on-demand TLS, native Prometheus, structured JSON logs, HTTP/3) that are otherwise multi-component setups on Nginx; (3) **OLS continuity validates the exact pattern in production** — five domains served via Caddy edge with TLS auto; (4) **the throughput gap is irrelevant at our scale** (10K-100K user range); when a project hits six-figure RPS, that's a re-evaluation trigger; (5) **operational simplicity for B2B SaaS**: the Caddyfile is auditable, Git-friendly, and minimal — eliminating an entire category of cert-renewal incidents; (6) **separation of concerns is preserved**: edge serves TLS / routing / observability, while the in-container static serving is decided independently in [AgDR-0104](AgDR-0104-nginx-alpine-as-static-container-server.md).

## Consequences

- **All paved-road deployments use Caddy as the edge reverse proxy**: TLS termination via automatic HTTPS (Let's Encrypt / ZeroSSL), multi-domain routing (app + staging + monitoring tools + tenant domains), public-traffic policy (block `/metrics`, request body limits, security headers).
- **Detailed Caddyfile structure, security headers, gzip / brotli, cache-control, on-demand TLS configuration** follow the **official Caddy documentation** at implementation time — not hardcoded in this AgDR.
- **Backend container** does not embed an edge-grade web server — the NestJS process binds the port directly and is reverse-proxied by Caddy at edge. Same pattern for monitoring containers.
- **Observability**: Caddy at edge exposes Prometheus metrics via the metrics module (gated for non-public scraping). Edge-Caddy structured JSON access logs are the canonical paved-road traffic log source.
- **HTTP/3 (QUIC)** is enabled by default at the Caddy edge layer.
- **WebSocket / SSE** terminate at the edge (Caddy). The known Caddy reload-drops-long-lived-connections issue ([#5471](https://github.com/caddyserver/caddy/issues/5471)) is mitigated at implementation time via standard patterns (blue-green deploy or terminating WS in the app tier behind Caddy).
- **On-demand TLS** is available for projects that need custom-domain-per-tenant — opted in per project.
- **Re-evaluation triggers** for moving away from Caddy at edge:
 - `nginx-acme` reaches v1.0 GA with DNS-01 + wildcard support and named B2B production adopters → reconsider Nginx at edge
 - A specific paved-road project hits sustained six-figure RPS where Caddy's throughput gap becomes decisive
 - Caddy ships a critical regression that breaks the edge use case
- **Migration path** if superseded later: Caddyfile → Nginx config rewrite is bounded (a Caddyfile is roughly 1/5 the line count of equivalent nginx, so the reverse direction is more verbose than complex). The TLS migration would be the harder part — moving to Nginx + nginx-acme depends on its maturity at that point.

## Baseline & Deviations

**Baseline:** [Caddy official documentation (automatic HTTPS + metrics + on-demand TLS)](https://caddyserver.com/docs/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260511235424/https://caddyserver.com/docs/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `/metrics` endpoint exposure | Caddy metrics module exposes `/metrics` publicly by default once enabled | Block `/metrics` from public traffic (allowed only on private network / Prometheus scraping) | Avoid leaking operational telemetry to the public internet; standard B2B SaaS posture |
| Request body size | Caddy default has no explicit body size limit | `request_body max_size 52mb` (OLS convention) | Defense-in-depth against accidental large uploads; per-project overridable for legitimate upload paths |
| HTTP/3 (QUIC) | Enabled by default in the official Docker image | Kept on by default at the edge | Matches vendor default; documented as a paved-road expected capability |
| On-demand TLS | Vendor presents on-demand TLS as opt-in feature | Not enabled by default; opt-in per project for custom-domain-per-tenant patterns | Avoid unbounded cert issuance for projects that don't need it; aligns with operational simplicity |

## Artifacts

- This AgDR
- Caddy official site: <https://caddyserver.com>
- Caddy sponsors / production users (Stripe, Hope Channel): <https://caddyserver.com/sponsor>
- Caddy automatic HTTPS docs: <https://caddyserver.com/docs/automatic-https>
- Caddy on-demand TLS docs: <https://caddyserver.com/docs/automatic-https#on-demand-tls>
- Caddy metrics (Prometheus): <https://caddyserver.com/docs/metrics>
- ngx_http_acme_module (preview, May 2026): <https://nginx.org/en/docs/http/ngx_http_acme_module.html>
- nginx-acme blog announcement (wildcards not supported): <https://blog.nginx.org/blog/native-support-for-acme-protocol>
- OLS reference: OLS (line 187 — Caddy edge, 5 domains, TLS auto)
- Comparative sources used:
 - <https://www.techplained.com/caddy-vs-nginx>
 - <https://ossalt.com/guides/traefik-vs-caddy-vs-nginx-reverse-proxy-self-hosting-2026>
 - <https://privatedevops.com/articles/nginx-vs-caddy-2026-reverse-proxy-comparison>
 - <https://johal.in/throughput-test-nginx-126-vs-caddy-28-vs/>
- Known operational caveat (long-lived connection reload): <https://github.com/caddyserver/caddy/issues/5471>
- In-container static serving decided in: [AgDR-0104](AgDR-0104-nginx-alpine-as-static-container-server.md)
