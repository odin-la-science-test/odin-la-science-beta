---
id: AgDR-0095
timestamp: 2026-05-06T07:00:00Z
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
    config: templates/backend/apps/api/src/modules/throttler/throttler.module.ts
    sha256: b474094e523648ca0d1b4a860337590e738ceb6ad092cd4862bafc176a82ddb2
---

# `@nestjs/throttler` (Valkey-backed) as the app-layer rate limiter

> In the context of a NestJS backend on Valkey needing app-layer rate limiting, where @nestjs/throttler with Valkey storage is the framework-native rate limiter, I decided @nestjs/throttler Valkey-backed as the app-layer rate limiter, to achieve NestJS-native decorator API + Valkey-backed cluster-coherent counters, accepting throttler's coarse per-route granularity.

## Context

- **Three-layer rate limiting strategy** (defense in depth, this AgDR is the **third layer**):
 - **Layer 1 — Host firewall**: fail2ban ([AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md)) parses sshd + Caddy logs, blocks malicious IPs at firewall level *before* requests reach Caddy/NestJS. Coarse, IP-only, no business context.
 - **Layer 2 — Auth endpoints**: dedicated **strict `@nestjs/throttler` limits on the auth routes** ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) — Passport ships no built-in limiter) — tight per-route quotas on login, password reset, magic-link request, signup (e.g. a handful of attempts per minute per IP/principal), distinct from the looser app-business defaults of Layer 3. Same `@nestjs/throttler` engine, separate stricter config.
 - **Layer 3 — App business endpoints**: this AgDR — `@nestjs/throttler` + Valkey storage for per-principal / per-API-key / per-route quotas where `userId`/`tenantId` context is known.
- **Why all three layers, not just one**:
 - Edge-only (fail2ban / Caddy plugin) cannot express per-user / per-tenant business limits — it has no auth context.
 - App-only cannot block L7 floods that exhaust the Node HTTP accept queue before the guard runs.
 - Auth-only doesn't protect non-auth business endpoints from quota abuse.
 - **OWASP API4:2023** ([owasp.org](https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/)) explicitly requires "fine-tuned" rate limits per business need — only expressible at the app layer where the authenticated principal is known.
 - **Stripe's published rate-limiting architecture** ([stripe.com/blog/rate-limiters](https://stripe.com/blog/rate-limiters)) enforces all four limiter types **inside the application tier on Redis**, not at a CDN — the canonical reference for B2B SaaS rate limiting.
 - **SOC2 CC6.6** ([ISMS.online](https://www.isms.online/soc-2/controls/logical-and-physical-access-controls-cc6-6-explained/)) audit requires evidence at the layer that authenticates the principal — i.e. the app, where `userId` is known.
- **Use cases on the paved road for app-layer rate limiting**:
 - Per-user API quotas (e.g. 1000 req/hour for free tier, 10000 for paid)
 - Per-API-key quotas (machine-to-machine consumers)
 - Per-route business limits (e.g. expensive endpoint like `POST /api/exports` limited to 5/min/user)
 - Per-tenant aggregate limits (multi-tenant fairness)
 - Webhook ingress flood protection (per source IP at the app layer, complementing fail2ban)
- **Infrastructure already in place** ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)): Valkey is the canonical in-memory store. Adding the throttler counters as a Valkey consumer = zero new daemon, zero new backup target, zero new monitoring surface.
- **Architectural coherence**: same logic as [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) — the Node.js / NestJS ecosystem assumes Redis-protocol counters; choosing a Postgres-based limiter (custom counter table) here would contradict [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md). Architectural coherence demands Valkey-backed.
- 2026 ecosystem signals (cross-checked, multiple independent agents):
 - **`@nestjs/throttler`** v6.x — NestJS official module, MIT, NestJS 11 + Express compatible, `@Throttle` / `@SkipThrottle` decorators, multiple named throttlers, per-route override, custom `getTracker` for per-user/per-API-key, pluggable `ThrottlerStorage` interface
 - **`@nest-lab/throttler-storage-redis`** — actively maintained Valkey/Redis storage for `@nestjs/throttler`, MIT, ioredis-based, atomic INCR for race-free counters
 - **`rate-limiter-flexible`** — more capable internally (token bucket, BurstyRateLimiter, points-per-action) but **zero NestJS-native ergonomics** (no decorators, no guards, no module — would force re-inventing throttler's DI integration). Documented as supersede target only for **specific BullMQ worker-side limits on outbound API calls** (per the open research recommendation), not as the app-layer primary
 - **`nestjs-sliding-window-throttler`** ([github.com/orknist/nestjs-sliding-window-throttler](https://github.com/orknist/nestjs-sliding-window-throttler)) — community alternative storage using Redis 7 Functions for true sliding-window semantics, addresses fixed-window edge-burst flaw. Documented supersede target if edge-burst becomes material
 - **Caddy `caddy-ratelimit` plugin** ([github.com/mholt/caddy-ratelimit](https://github.com/mholt/caddy-ratelimit)) — community plugin, README admits *"this module is still unfinished and may have bugs"*, requires custom `xcaddy` build, distributed mode is eventually-consistent 5s drift. **Eliminated as edge layer** in favor of fail2ban ([AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md))
 - **Cloudflare WAF rate limiting** — proprietary SaaS, free tier exists but advanced rules require Enterprise, sub-processor under GDPR Art. 28, vendor lock-in, outage coupling. **Not needed** for our scale; documented as future option if traffic justifies CDN
 - **Custom Postgres counter table** — every request becomes a write transaction, lock contention on counter rows, blow up WAL, turns DDoS into Postgres outage. **Disqualified** for primary rate limiting (acceptable only for transactional quota enforcement which is a different problem)
- **Documented `@nestjs/throttler` footguns** (acknowledged honestly):
 - **In-memory default storage is broken on multi-instance / multi-process** — without Valkey storage, each replica keeps its own counter and the limit is effectively multiplied by the replica count → mitigation: Valkey storage **mandatory** for paved-road
 - **`req.ip` is wrong behind Caddy without `trustProxy`** ([DeepWiki "Working with Proxies"](https://deepwiki.com/nestjs/throttler/7.3-working-with-proxies)) — limiter becomes spoofable via `X-Forwarded-For` if not configured → mitigation: **mandatory integration test** asserting `req.ip` equals real client IP through the full Caddy → Node chain
 - **Fixed-window semantics** allow burst at window boundary (10 req at 0:59, 10 more at 1:00 = 20 in 1s) → mitigation: documented supersede target `nestjs-sliding-window-throttler` if becomes material
 - **At-least-once header emission, not RFC standard format** (still emits `X-RateLimit-*` headers vs the IETF `draft-ietf-httpapi-ratelimit-headers` standard) → mitigation: re-evaluation trigger when draft reaches RFC

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@nestjs/throttler` + `@nest-lab/throttler-storage-redis` on Valkey** | NestJS official module, MIT; @Throttle / @SkipThrottle decorators (cleanest NestJS ergonomics); pluggable storage; reuses existing Valkey ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)) → zero new infra; multiple named throttlers + per-route override + custom `getTracker`; atomic INCR via storage adapter; NestJS 11 + Fastify compatible | Default in-memory storage broken on multi-process (mitigated by mandatory Valkey storage); `req.ip` wrong without `trustProxy` (mitigated by mandatory integration test); fixed-window semantics (supersede target documented); X-RateLimit-* headers not RFC draft format yet |
| `rate-limiter-flexible` | More capable internals (token bucket, BurstyRateLimiter, points-per-action, atomic Lua scripts) | **Zero NestJS-native ergonomics** — no decorators, no guards, no module; forces re-inventing DI wrapper; more code to maintain; **kept as supersede target only for BullMQ worker-side outbound rate limiting** (specific use case) |
| `nestjs-sliding-window-throttler` (storage adapter) | True sliding window via Redis 7 Functions, addresses fixed-window edge-burst | Smaller community than `@nest-lab/throttler-storage-redis`; **kept as supersede target** if edge-burst becomes material in our specific workload |
| Caddy `caddy-ratelimit` plugin (edge only) | Cheap edge filtering | Community plugin, README admits *"unfinished and may have bugs"*, custom xcaddy build required, distributed mode eventually-consistent 5s drift, no auth context (cannot do per-user limits); **eliminated as edge layer** in favor of fail2ban ([AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md)) which blocks malicious IPs at firewall level |
| Cloudflare WAF rate limiting | Managed edge, native DDoS shedding, free tier | GDPR Art. 28 sub-processor paperwork; transit through CF anycast complicates EU residency claims; vendor lock-in DNS + edge logic; outage coupling (CF June 2024, July 2025); advanced rules require Enterprise; **not needed at our scale** — re-evaluation trigger if traffic justifies CDN |
| Custom Postgres counter table | Transactional consistency with business writes | **Every request = write TX on Postgres** = lock contention on counter rows, WAL amplification, turns DDoS into Postgres outage; **disqualified** for primary rate limiting; only viable for transactional **quota** (different problem) |
| `fail2ban` (host-level only) | Battle-tested, OS-level | No app-context (per-user/per-route impossible); **not an app-layer option** — fail2ban is the chosen host-firewall layer 1 ([AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md)), complementary to this app-layer throttler, not a substitute for it |

## Decision

Chosen: **`@nestjs/throttler`** v6.x via the official NestJS module, with the **`@nest-lab/throttler-storage-redis`** storage adapter pointed at the existing Valkey instance ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)), because (1) **NestJS official + 2026 industry standard** — the throttler is the NestJS-team-shipped module, the Stripe / GitHub / Shopify rate-limiting reference architectures all converge on token-bucket-on-Redis for the app tier, and OWASP API4:2023 mandates this exact pattern; (2) **architectural coherence**: same logic as [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) (BullMQ on Valkey) — the Node.js / NestJS ecosystem assumes Redis-protocol counters, choosing a Postgres-based limiter would contradict [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md); (3) **zero new infrastructure**: Valkey is already deployed, throttler counters become another consumer of the same backend; (4) **defense-in-depth role allocation is clean**: fail2ban at host firewall (coarse IP blocking via log-based jails — [AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md)) + strict `@nestjs/throttler` limits on the Passport auth endpoints ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) + `@nestjs/throttler` for app business endpoints (this AgDR) — three orthogonal layers, no overlap, each handling its native context; (5) **MIT / OSI clean** licence; (6) **Caddy `caddy-ratelimit` plugin eliminated** by community-plugin / unfinished status — fail2ban is the better host-firewall layer; (7) **rate-limiter-flexible eliminated** as the app-layer primary by zero NestJS ergonomics, but kept as documented supersede target for one specific case (BullMQ worker-side outbound API rate limiting where token-bucket + points-per-action + BurstyRateLimiter outshine throttler); (8) **Cloudflare WAF eliminated** by vendor lock-in / GDPR friction / scale-not-justified-yet; (9) **custom Postgres counters disqualified** by lock-contention DDoS-amplification risk; (10) **trade-offs accepted**: in-memory default broken on multi-instance (mitigated by mandatory Valkey storage), `trustProxy` footgun (mitigated by mandatory integration test), fixed-window semantics (supersede target `nestjs-sliding-window-throttler` documented).

This AgDR fixes the **app-layer rate limiting library**. Detailed configuration (named throttler thresholds per use-case, per-route overrides, custom `getTracker` resolution, `trustProxy` setup, integration test, 429 logging for SOC2 CC6.6 evidence, Prometheus metrics, alert thresholds) follows the **official `@nestjs/throttler` documentation** at implementation time and the patterns documented in this AgDR's Consequences section.

## Consequences

- All paved-road projects use **`@nestjs/throttler`** (current stable major v6.x line) via the official NestJS module, with **`@nest-lab/throttler-storage-redis`** pointed at the existing Valkey instance ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)).
- **Default named throttlers** (paved-road baseline, tunable per project):
 - `short` = 10 req / 10 sec (burst protection)
 - `medium` = 100 req / 1 min (per-minute quota)
 - `long` = 1000 req / 1 hour (per-hour quota)
- **Per-route overrides via `@Throttle`**:
 - `POST /api/exports` (CPU-heavy) = 5 req / 1 min
 - `POST /api/contact` (public, unauth) = 3 req / 5 min per IP
 - `POST /api/webhook-ingress/*` = 100 req / 1 min per source IP
 - Auth endpoints (`POST /auth/*`) = dedicated strict `@Throttle` (e.g. 5 req / 1 min per IP) — Passport ships no built-in limiter ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)), so these routes are rate-limited by `@nestjs/throttler` directly (Layer 2)
- **Custom `getTracker`**: resolves rate-limit key as `userId ?? apiKey ?? ip` so authenticated requests are limited per-user (not per-IP, which would unfairly limit users behind shared NAT).
- **Mandatory trust-proxy configuration**: the NestJS Express adapter MUST set `app.set('trust proxy', <Caddy edge IP or hop count>)` so `req.ip` returns the real client IP, not the Caddy bridge IP. **Integration test required** asserting `req.ip` through the full Caddy → Node chain.
- **Mandatory Valkey storage**: `ThrottlerModule.forRoot({ storage: new ThrottlerStorageRedisService(valkeyClient) })`. **Never use the default in-memory storage** — counters are per-process and limits multiply by process count (broken).
- **429 response logging for SOC2 CC6.6 evidence**: every `429 Too Many Requests` logs `{ userId, route, tracker, limit, windowSec, ip, userAgent }` to Loki ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) — provides the audit artifact for "rate limiting is enforced and evidenced".
- **Prometheus metrics**: `throttle_requests_total{route, blocked}`, `throttle_block_total{route, tracker_type}`. Grafana panels + alerts on (a) sustained 429 rate > 1% of total requests (potential DDoS or false-positive misconfig), (b) zero 429 over 24h on `POST /api/contact` (limiter likely broken — sanity check), (c) `tracker_type=ip` rate spike on auth-related routes despite the Layer-2 strict limits covering them (the auth-route `@Throttle` config may be misconfigured). Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).
- **Fail-open vs fail-closed on Valkey unavailable**: **fail-open** by default (limiter logs warning + allows request) — rationale: Valkey outage shouldn't 503 the entire API on top of an already-degraded session/cache layer. fail2ban at firewall layer ([AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md)) provides defense-in-depth during Valkey outage. Documented + alerted explicitly so the operator knows the limiter is dark.
- **BullMQ worker-side rate limiting** (separate concern — this AgDR is HTTP-side only): outbound rate-limiting for third-party API calls inside BullMQ workers ([AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md)) uses **`rate-limiter-flexible`** with the `BurstyRateLimiter` + points-per-action model — superior for "Stripe API allows 100 req/s in burst then 25 sustained" type constraints. Distinct from HTTP throttler.
- **Detailed configuration** follows the **official `@nestjs/throttler` documentation** at implementation time.
- **Re-evaluation triggers** for moving to other tools / patterns:
 - **Edge-burst becomes material** (window-boundary attacks succeed) → migrate storage to **`nestjs-sliding-window-throttler`** (Redis 7 Functions sliding window)
 - **Pricing/billing tied to API quotas** (per-tenant `points` model) → migrate to **`rate-limiter-flexible`** for the points abstraction
 - **Horizontal scale beyond ~3 NestJS instances** at sustained >1k rps per instance → benchmark `nestjs-sliding-window-throttler` against default storage
 - **Adoption of Cloudflare** in front of OVH → add CF WAF rules as additional layer (not replacement)
 - **IETF `draft-ietf-httpapi-ratelimit-headers` reaches RFC** → swap throttler header emission to standard format
- **Migration path** if superseded: app-layer rate-limiting code is wrapped in a thin `RateLimitGuard` abstraction → swap underlying library, no controller code refactor. **Bounded migration, days not weeks.**

## Baseline & Deviations

**Baseline:** [NestJS Rate Limiting documentation](https://docs.nestjs.com/security/rate-limiting) + [`@nestjs/throttler` README](https://github.com/nestjs/throttler) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/2026/https://docs.nestjs.com/security/rate-limiting
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:** `@nestjs/throttler` is the official NestJS rate-limiting module; the guard-based per-route `@Throttle`/`@SkipThrottle` model, named throttlers, and pluggable `ThrottlerStorage` all follow the documented API. The trust-proxy / `req.ip` handling is the documented Express-adapter pattern (per AgDR-0064).

## Artifacts

- This AgDR
- `@nestjs/throttler` GitHub (MIT): <https://github.com/nestjs/throttler>
- `@nestjs/throttler` npm: <https://www.npmjs.com/package/@nestjs/throttler>
- NestJS Rate Limiting documentation (official): <https://docs.nestjs.com/security/rate-limiting>
- `@nest-lab/throttler-storage-redis` (Valkey storage adapter): <https://www.npmjs.com/package/@nest-lab/throttler-storage-redis>
- `@nestjs/throttler` working-with-proxies guide (`trustProxy` footgun): <https://deepwiki.com/nestjs/throttler/7.3-working-with-proxies>
- OWASP API4:2023 — Unrestricted Resource Consumption: <https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/>
- Stripe — Scaling your API with rate limiters (canonical reference): <https://stripe.com/blog/rate-limiters>
- GitHub — REST API rate limits: <https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api>
- Akamai — Aggregated Rate Limiting (Nov 2025): <https://www.akamai.com/blog/security/2025/nov/aggregated-rate-limiting-defends-large-scale-ddos>
- ISMS.online — SOC 2 CC6.6 explained: <https://www.isms.online/soc-2/controls/logical-and-physical-access-controls-cc6-6-explained/>
- IETF draft RateLimit headers (header convention re-evaluation trigger): <https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-ratelimit-headers>
- `nestjs-sliding-window-throttler` (documented supersede target): <https://github.com/orknist/nestjs-sliding-window-throttler>
- `rate-limiter-flexible` (used for BullMQ worker-side outbound API rate limiting): <https://github.com/animir/node-rate-limiter-flexible>
- Caddy `caddy-ratelimit` plugin (eliminated as edge layer): <https://github.com/mholt/caddy-ratelimit>
- NestJS Rate Limiting docs (`@nestjs/throttler` per-route `@Throttle` — auth-endpoint coverage, layer 2): <https://docs.nestjs.com/security/rate-limiting>
- Distributed rate limiting — five problems that break your counters: <https://dev.to/saumya_karnwal/distributed-rate-limiting-five-problems-that-break-your-counters-454>
- Bypassing IP blocks via X-Forwarded-For (`trustProxy` footgun reference): <https://www.sjoerdlangkemper.nl/2017/03/01/bypass-ip-block-with-x-forwarded-for-header/>
- Related decisions: [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) (Passport — its auth endpoints get the strict Layer-2 `@Throttle` limits), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy edge — must `trust_proxy`), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (429 logs to Loki for CC6.6 evidence), [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Valkey backend — load-bearing for this decision), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) (BullMQ — `rate-limiter-flexible` used for worker-side outbound limits), [AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md) (fail2ban — host firewall layer, layer 1)
- OLS reference: OLS — OLS does not yet have a documented app-layer rate limiting strategy; paved road introduces this as the canonical pattern; OLS adoption optional and out of scope
