---
id: AgDR-0092
timestamp: 2026-05-06T08:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: meta-policy
user_validated_date: 2026-05-06
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/selective-caching-no-cache-manager-abstraction.md
---

# Selective caching pattern: no `@nestjs/cache-manager` abstraction by default

> In the context of a NestJS + Valkey paved-road where blanket use of @nestjs/cache-manager invites lazy whole-route caching, facing the trade-off between cache-correctness and cache-coverage, I decided to forbid blanket @nestjs/cache-manager and adopt selective per-call Valkey caching, to achieve cache-by-design discipline and avoid stale-cache bugs, accepting more boilerplate per cached call.

## Context

- **Valkey is already deployed** ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)) for Passport sessions ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) + BullMQ queues ([AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md)) + `@nestjs/throttler` rate-limit counters ([AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md)). `ioredis` is therefore already a transitive dependency of the paved-road stack — adding it as a direct cache client requires no new dependency.
- **Empirical 2026 evidence on real NestJS B2B SaaS production codebases** (sourced via examination of public `package.json` files):
 - **Twenty** (CRM, [twenty-server/package.json](https://github.com/twentyhq/twenty/blob/main/packages/twenty-server/package.json)): `@nestjs/cache-manager ^2.3.0` + `cache-manager ^5.4.0` + `cache-manager-redis-yet ^4.1.2` + `ioredis 5.6.0` — full canonical NestJS cache stack (the only one of the 5 examined)
 - **Novu** (notification platform, [novu/apps/api/package.json](https://github.com/novuhq/novu/blob/next/apps/api/package.json)): `ioredis 5.10.1` + `lru-cache ^11.2.4` + no cache-manager — uses ioredis direct for cache + lru-cache in-process for hot data
 - **Medusa** (ecommerce, [v2.11.0 release notes](https://github.com/medusajs/medusa/releases/tag/v2.11.0)): custom `@medusajs/cache-redis` module built on `ioredis` (introduced as stable abstraction Oct 2025) — no cache-manager dependency
 - **Vendure** (NestJS ecommerce, [RedisCachePlugin docs](https://docs.vendure.io/reference/typescript-api/cache/redis-cache-plugin)): ships `RedisCachePlugin` directly on `ioredis ≥5.3.2` — no cache-manager
 - **Cal.com** (self-hosted NestJS+Next.js): root `package.json` does not declare cache-manager or @nestjs/cache-manager; Redis used primarily for queues/sessions
 - **Score: 4/5 NestJS pros do NOT install `@nestjs/cache-manager`.** Only Twenty uses the docs-canonical pattern.
- **Adoption rate data** (npm, May 2026): `ioredis` ~9.6M weekly downloads (universal); `@nestjs/cache-manager` 166 GitHub stars + materially smaller npm trend. State of JS 2025 does not even pose a question on caching libraries (not a major debate topic in the ecosystem).
- **Documented `@nestjs/cache-manager` v3 issues in 2025-2026** (Keyv migration unfinished):
 - [nestjs/nest #14580](https://github.com/nestjs/nest/issues/14580) — `CacheModule + keyv/redis not working` (our adapter is Express per AgDR-0064)
 - [nestjs/nest #14358](https://github.com/nestjs/nest/issues/14358) — `CacheManager.caching is not a function` (v5→v6 silent breaking change, blog posts older than ~6 months are wrong)
 - [nestjs/nest #14466](https://github.com/nestjs/nest/issues/14466) — TTL doc misleading (NestJS docs say seconds, Keyv expects milliseconds → guaranteed first-deploy footgun)
- **2025-2026 industry tilt against blanket caching**:
 - **authentik 2025.10 (Oct 28, 2025)** removed Redis entirely ([blog](https://goauthentik.io/blog/2025-11-13-we-removed-redis/)): migration over 4 releases, ~50% more Postgres connections, slight WS latency increase, BUT user sessions improved (-2-3 queries/req via JOINs), reduced ops burden, eliminated Redis license drama
 - **Rails 8** (Oct 2024) adopted "Solid stack" as default — Solid Cache backed by Postgres
 - **Laravel 11** ships database-default cache
 - **Notion** scaled to 200B+ blocks via Postgres sharding (480 logical shards), not via Redis cache layer
 - **Linear** uses custom DB cache in front of Postgres + IndexedDB client-side, no public Redis-as-cache
 - **Stripe** uses purpose-built in-memory caches per concern, not generic cache-aside
- **Top non-NestJS B2B SaaS rarely advertise generic Redis cache-aside** as their scaling story — they shard the primary DB, build purpose-specific caches, or rely on framework / edge cache (Vercel `unstable_cache`, Next.js 16 Cache Components Dec 2025).
- **RGPD Article 17 (right to erasure) makes cache complexity a compliance liability**: any cache layer holding PII derivatives requires a documented invalidation path on user deletion. With `cache-manager` + Keyv, there is no native tag-based invalidation → only honest answer to a regulator is `FLUSHDB`. Tenant-prefixed key namespacing in a thin custom wrapper (`tenant:{id}:user:{uid}:*`) is far cleaner: `invalidateUser(uid)` becomes `SCAN + UNLINK` with a known prefix.
- **The "premature caching is the root of all evil" axiom** is reaffirmed in 2025-2026 SaaS engineering practice — most caching pain (stampede, stale data, PII leak via key collision, cache-induced OOM, multi-instance split-brain) is caused by adding caching too early, before the actual hotspot is profiled.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Selective patterns: no abstraction by default + 3 documented opt-in patterns (lru-cache + ioredis-wrapper + Caddy cache-handler)** | Empirical 2026 NestJS B2B SaaS standard (4/5 major production codebases); minimum cache complexity surface; no abstraction layer to debug; no Keyv migration footguns; no L1+L2 split-brain risk; explicit opt-in discipline avoids premature optimization; clean RGPD invalidation via tenant-prefixed keys + explicit `invalidateUser(userId)`; `ioredis` already in stack for Valkey; `lru-cache` ISC OSS proven; Caddy `cache-handler` (Souin) RFC 7234 compliant for HTTP layer | Deviates from "official" NestJS docs recommendation (which proposes `@nestjs/cache-manager` as default); future projects may need cache-manager later (re-evaluation trigger documented) |
| `@nestjs/cache-manager` v3 + `cache-manager` v7 + `@keyv/redis` (the "official" pattern) | NestJS docs recommend it; Twenty uses it; cleanest DI integration if it works | **4/5 major NestJS B2B SaaS DON'T use it**; 3 documented unfinished v6→v7 Keyv migration bugs ([#14580](https://github.com/nestjs/nest/issues/14580), [#14358](https://github.com/nestjs/nest/issues/14358), [#14466](https://github.com/nestjs/nest/issues/14466)); `CacheInterceptor` no single-flight stampede protection; no native tag invalidation (RGPD pain); abstraction layer for marginal benefit |
| `@nestjs/cache-manager` + `cache-manager-ioredis-yet` (older pre-Keyv pattern) | Avoids Keyv migration bugs; Twenty uses it | Pinned to `cache-manager@^5` (won't get v6+ improvements); same abstraction-layer-for-marginal-benefit critique; gradual divergence from upstream |
| `bentocache` + custom NestJS wrapper | Best-in-class feature set (L1+L2 + Bus sync + single-flight stampede + tag invalidation + grace periods + namespaces + OpenTelemetry); MIT | No official NestJS module (must wrap in custom provider ~30 lines); smaller community (~640 stars); not adopted by any of the 5 NestJS B2B SaaS examined; would be pioneering |
| `ioredis` direct + custom `CacheService` (without lru-cache or Caddy edge) | Single-tier, simple | Misses in-process L1 for hot immutable values; misses HTTP-cacheable GET pattern via edge |
| Multi-tier `lru-cache` L1 + Valkey L2 with full Pub/Sub backplane | Stack Overflow-grade architecture | Disproportionate complexity for B2B SaaS paved-road; would force operating a Pub/Sub fan-out backplane; documented as supersede target if multi-instance scale-out triggers it |
| Skip caching entirely (Postgres-first only, like authentik) | Simplest, single storage to backup/audit/invalidate | External API responses still benefit from cache (you can't query-plan around a 400ms Stripe call); CPU-expensive computed values benefit; this is the "70% solution" not 100% |
| Cloudflare cache (HTTP edge) | Managed, no daemon | GDPR sub-processor; transit through CF anycast complicates EU residency claims; vendor lock-in; not needed at our scale |

## Decision

Chosen: **Selective caching pattern: NO `@nestjs/cache-manager` abstraction installed by default; three documented opt-in patterns activated per-project only after profiling demonstrates specific need**, because (1) **empirical 2026 NestJS B2B SaaS evidence is decisive** — 4 out of 5 leading production NestJS codebases (Novu, Medusa, Vendure, Cal.com) do NOT install `@nestjs/cache-manager`, only Twenty does; this is the industry-standard NestJS pattern, not the docs-canonical pattern; (2) **`@nestjs/cache-manager` v3 has multiple unfinished v6→v7 Keyv migration bugs** ([nestjs/nest #14580](https://github.com/nestjs/nest/issues/14580), [#14358](https://github.com/nestjs/nest/issues/14358), [#14466](https://github.com/nestjs/nest/issues/14466)) that would bite us in production within the first deployment; (3) **2025-2026 industry tilt against blanket caching** is real — authentik removed Redis entirely, Rails 8 Solid Cache + Laravel 11 default to Postgres-backed cache, Notion + Linear + Stripe rely on sharding / purpose-built caches / framework cache rather than generic Redis cache-aside; (4) **RGPD Article 17 + cache complexity = compliance liability** — keyless cache abstractions force `FLUSHDB`-only invalidation on user deletion, vs explicit tenant-prefixed key namespacing in a thin custom wrapper which makes `invalidateUser(uid)` a clean `SCAN + UNLINK`; (5) **`ioredis` is already in the stack** as a transitive dependency of the Valkey decision ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)) — adding it as a direct cache client requires no new dependency; (6) **the three documented opt-in patterns are individually battle-tested**: `lru-cache` (ISC, isaacs, Node.js standard) for in-process hot immutable, `ioredis` direct (~9.6M weekly downloads) wrapped in a custom `CacheService` for tenant-scoped Valkey-backed cache with explicit RGPD invalidation, Caddy `cache-handler` (Souin, RFC 7234) for HTTP edge cache with request coalescing and `PURGE` endpoint; (7) **`@nestjs/cache-manager` eliminated** as default by empirical adoption gap + Keyv migration bugs + abstraction-for-marginal-benefit; **bentocache eliminated** as default by no NestJS official adapter + small community (would be pioneering); (8) **trade-offs accepted**: deviates from official NestJS docs recommendation (justified by empirical adoption pattern of 4/5 major NestJS B2B SaaS), future projects may eventually need a cache-manager-style abstraction (re-evaluation trigger documented).

This AgDR fixes the **default caching strategy for the paved road** = **NO cache layer installed by default**, with three documented opt-in patterns to activate per-project when profiling justifies. Detailed configuration (when to enable each pattern, key naming conventions, TTL strategies, RGPD invalidation procedure, observability wiring) follows the patterns documented in this AgDR's Consequences section.

## Consequences

- **Paved-road project template ships zero cache configuration**. No `@nestjs/cache-manager` import, no `cache-manager` dependency, no `CacheInterceptor` registered.
- **Postgres tuning is the first line of read performance**: every paved-road project ships a baseline `postgresql.conf` with `shared_buffers ≈ 25% of VPS RAM` (per Postgres docs guidance) + `effective_cache_size ≈ 75% of VPS RAM` + `work_mem` tuned for typical query complexity. This alone covers most read performance needs at early-to-mid SaaS scale.
- **Prisma 7 batching is the second line**: paved-road convention requires batching N+1-prone reads via `findMany({ where: { id: { in: [...] } } })`, with NestJS DataLoader pattern recommended for GraphQL-style cross-resolver batching.
- **Three documented opt-in caching patterns**, activated per-project only when profiling demonstrates a specific endpoint warrants it:

 **Pattern 1 — `lru-cache` (ISC, isaacs) in-process** for hot immutable non-PII data:
 - Use cases: parsed JWT public keys, compiled Regex / Zod schemas, lookup tables loaded at boot, expensive computed values that do not vary per user
 - Library: `lru-cache` (current stable major)
 - Pattern: declared in NestJS provider as a singleton, populated lazily, TTL not strictly required (immutable)
 - **NEVER for PII** (per-process cache cannot be invalidated cleanly across replicas on RGPD deletion)

 **Pattern 2 — `ioredis` direct with custom `CacheService` wrapper** on Valkey for tenant-scoped data:
 - Use cases: external API responses (Stripe customer lookup, geocoding API), per-tenant aggregates, expensive Postgres query results that are user-tenant-scoped
 - Library: `ioredis` (already in stack via [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)) wrapped in `src/cache/cache.service.ts` (~80 lines)
 - **Mandatory key naming convention**: `<service>:<resource>:tenant:{tenantId}:user:{userId}:<identifier>` — RGPD invalidation = `SCAN + UNLINK MATCH user:{uid}:*`
 - **Mandatory `invalidateUser(userId)` method** in CacheService for RGPD Article 17 compliance
 - **Single-flight stampede protection**: in-memory `Map<key, Promise>` to coalesce concurrent identical `getOrSet` calls (~10 lines)
 - TTL explicit per call site (no global default)
 - Fail-open on Valkey unavailability (logged warning, allow request, factory function still runs)

 **Pattern 3 — Caddy `cache-handler` (Souin)** at the edge for HTTP-cacheable GETs:
 - Use cases: public landing data, `/api/health`, paginated public lists, anything explicitly marked `Cache-Control: public, max-age=N` by the NestJS controller
 - Plugin: [`caddyserver/cache-handler`](https://github.com/caddyserver/cache-handler) built into Caddy via `xcaddy`, Valkey backend
 - RFC 7234 compliant, request coalescing built-in (no stampede), per-`Vary` header cache keys, `PURGE` endpoint for RGPD invalidation
 - Application code stays cache-free; cache lives entirely at the edge layer

- **What we do NOT install by default**:
 - `@nestjs/cache-manager` (4/5 major NestJS B2B SaaS don't use it; Keyv migration bugs)
 - `cache-manager` library
 - `bentocache` (no official NestJS adapter)
 - Multi-tier L1+L2 with Pub/Sub backplane (disproportionate complexity)

- **When a project genuinely needs `@nestjs/cache-manager`** (e.g. team prefers DI-based interceptor pattern, multi-backend pluggability matters): **add it project-locally**, do not back-port to the paved-road template. If multiple projects independently reinvent it → re-evaluation trigger fires.

- **RGPD Article 17 procedure** for projects using Pattern 2 (Valkey-backed cache):
 1. User invokes right to erasure
 2. App calls `cacheService.invalidateUser(userId)` → `SCAN MATCH *user:{userId}:* | UNLINK` (executes in O(N) across the Valkey keyspace, but bounded by total cache size which is limited by `maxmemory`)
 3. Postgres deletion happens in the same transaction
 4. Audit log written to Loki ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) with `userId` (hashed for log retention) + cache keys evicted

- **Monitoring**: when caching is enabled per-project, expose Prometheus metrics: `cache_hits_total{layer}`, `cache_misses_total{layer}`, `cache_evictions_total{layer, reason}`, `cache_size_bytes{layer}`. Grafana panels + alerts on hit rate < 50% (cache underperforming) or stampede events > 0 (single-flight protection failing). Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).

- **Detailed configuration** of each opt-in pattern follows the official documentation of the underlying library at implementation time (`lru-cache` docs, `ioredis` docs, Caddy `cache-handler` docs).

- **Re-evaluation triggers** for revisiting this "no cache abstraction by default" stance:
 - **Multiple paved-road projects independently reinvent the same caching abstraction** → consolidate by adopting `@nestjs/cache-manager` v4+ (assumed Keyv-stable by then) or bentocache as the paved-road default
 - **`@nestjs/cache-manager` v4 ships with Keyv migration bugs resolved AND the NestJS B2B SaaS production landscape (Novu, Medusa, Vendure, Cal.com) shifts adoption toward it** → reconsider as default
 - **bentocache hits 1k+ stars and ships an officially-blessed NestJS adapter** → reconsider as the modern feature-rich default
 - **A paved-road project genuinely needs HybridCache-style L1+L2 with Pub/Sub backplane** for multi-instance correctness → adopt bentocache for that project + document the pattern
 - **Postgres-first paradigm wins broadly in Node.js** (Rails 8 / Laravel 11 + adoption stories like authentik 2025.10 spread to Node.js) → revisit [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) Valkey decision in parallel

- **Migration path** if superseded: adopting `@nestjs/cache-manager` later = standard NestJS module installation + module registration, no application code refactor since we have no abstraction to undo. **Bounded migration, hours not days.**

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Internal paved-road policy decision deliberately *deviating* from the official NestJS Caching documentation (which recommends `@nestjs/cache-manager` as the default). No single authoritative vendor baseline applies because the decision explicitly composes three independent libraries (`lru-cache`, `ioredis`, Caddy `cache-handler`/Souin) as opt-in patterns rather than adopting any one as the canonical stack. The empirical 2026 evidence (4/5 major NestJS B2B SaaS opting out of `@nestjs/cache-manager`) is an industry observation, not a configurable spec to align with — each underlying library will be aligned to its own vendor docs at the per-project opt-in time.

## Artifacts

- This AgDR
- `lru-cache` (ISC, Pattern 1): <https://github.com/isaacs/node-lru-cache>
- `ioredis` (MIT, Pattern 2 client): <https://github.com/redis/ioredis>
- Caddy `cache-handler` (Souin, Apache-2.0, Pattern 3): <https://github.com/caddyserver/cache-handler>
- Souin (RFC 7234 HTTP cache, Apache-2.0): <https://github.com/darkweak/souin>
- NestJS Caching documentation (the official recommendation we deliberately deviate from): <https://docs.nestjs.com/techniques/caching>
- `@nestjs/cache-manager` (the abstraction we deliberately don't install by default): <https://github.com/nestjs/cache-manager>
- Empirical NestJS B2B SaaS production codebase examination — Twenty (uses cache-manager): <https://github.com/twentyhq/twenty/blob/main/packages/twenty-server/package.json>
- Empirical examination — Novu (no cache-manager, uses ioredis + lru-cache): <https://github.com/novuhq/novu/blob/next/apps/api/package.json>
- Empirical examination — Medusa v2.11.0 (custom @medusajs/cache-redis on ioredis): <https://github.com/medusajs/medusa/releases/tag/v2.11.0>
- Empirical examination — Vendure RedisCachePlugin (ioredis direct): <https://docs.vendure.io/reference/typescript-api/cache/redis-cache-plugin>
- npm trends comparison (ioredis vs cache-manager vs @nestjs/cache-manager): <https://npmtrends.com/@nestjs/cache-manager-vs-cache-manager-vs-ioredis>
- `@nestjs/cache-manager` v3 documented Keyv migration bugs: <https://github.com/nestjs/nest/issues/14580>, <https://github.com/nestjs/nest/issues/14358>, <https://github.com/nestjs/nest/issues/14466>
- authentik 2025.10 — "We removed Redis" (industry tilt evidence): <https://goauthentik.io/blog/2025-11-13-we-removed-redis/>
- Rails 8 Solid Cache (industry tilt evidence): <https://github.com/rails/solid_cache>
- Laravel 11 database cache (industry tilt evidence): <https://laravel.com/docs/11.x/cache>
- Notion sharding Postgres at scale (no Redis cache-aside): <https://www.notion.com/blog/sharding-postgres-at-notion>
- Linear DB cache + IndexedDB pattern (no Redis cache-aside): <https://www.fujimon.com/blog/linear-sync-engine>
- Stripe idempotency caching (purpose-built, not generic): <https://stripe.com/blog/idempotency>
- Cache stampede single-flight pattern reference: <https://en.wikipedia.org/wiki/Cache_stampede>
- bentocache (documented re-evaluation alternative): <https://github.com/Julien-R44/bentocache>
- Related decisions: [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (Postgres tuning is the first line), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) (Prisma batching is the second line), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy edge — Pattern 3 host), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (RGPD audit logs), [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Valkey + ioredis already in stack), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) (BullMQ uses Valkey, not via cache-manager), [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md) (Throttler uses Valkey via @nest-lab/throttler-storage-redis, not via cache-manager)
- OLS reference: OLS — OLS does not yet have a documented application caching strategy; paved road formalizes "no cache layer by default + 3 opt-in patterns" as the canonical posture; OLS adoption optional and out of scope
