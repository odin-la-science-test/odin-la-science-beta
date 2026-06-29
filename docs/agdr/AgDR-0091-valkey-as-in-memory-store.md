---
id: AgDR-0091
timestamp: 2026-05-06T05:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: BSD-3-Clause
license_osi: true
cost_model: free-self-host
boring_choice: forced-move
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/valkey/valkey.conf
    sha256: 464f9f6c62df7e57bf81026527a8185b99d07c291810ad90c58831a065e324e5
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'valkey/valkey' }
---

# Valkey as the in-memory key-value store, queue and cache backend

> In the context of a self-hosted paved-road needing an in-memory key-value store + queue + cache backend, where Valkey is the OSS Redis fork governed by the Linux Foundation post-Redis BSL drama, I decided Valkey as the in-memory store, to achieve Redis-protocol compatibility + free-OSS governance, accepting one McKinley forced-move token.

## Context

- **NestJS / Node.js ecosystem is RESP-centric** — `@nestjs/bullmq` (NestJS official queue module) assumes Redis-protocol; `@nestjs/throttler` (NestJS official rate-limiting module) defaults to Redis storage; `ioredis` is the canonical Node.js Redis client; Passport persistent sessions (`connect-redis` + `express-session`, [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) ride first-class on Redis-protocol session storage. **Choosing a Redis-protocol-incompatible backend means swimming against the NestJS ecosystem current.**
- **Use cases on the paved road**:
 - Passport session store ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) — fast read/write of `{sessionId → userId, expiry}`
 - Future background jobs (BullMQ-style) — see future companion AgDR
 - Future rate limiting counters (`@nestjs/throttler`) — see future companion AgDR
 - Application-level cache — sub-millisecond read of "expensive query result" / "pre-computed value"
 - Distributed locks — coordinated mutual exclusion across container restarts
 - Pub/sub — NestJS event bus / WebSocket fanout if needed
- **2024 Redis license drama** (timeline confirmed by direct sources):
 - **2024-03-20**: Redis Inc. relicensed Redis 7.4+ to RSALv2 + SSPLv1, abandoning BSD-3-Clause ([Redis blog](https://redis.io/blog/redis-adopts-dual-source-available-licensing/), [InfoQ](https://www.infoq.com/news/2024/03/redis-license-open-source/), [The Register](https://www.theregister.com/2024/03/22/redis_changes_license/))
 - **2024-03-28**: Linux Foundation forked Redis 7.2.4 as **Valkey** under BSD-3-Clause, founding maintainers from AWS / Ericsson / Google / Oracle / Snap ([LF press release](https://www.linuxfoundation.org/press/linux-foundation-launches-open-source-valkey-community), [Phoronix](https://www.phoronix.com/news/Linux-Foundation-Valkey))
 - **2024-12**: Salvatore Sanfilippo (antirez, Redis original author) returned to Redis Inc. as evangelist
 - **2025-05-01**: Redis 8.0 added AGPLv3 as a third license option (OSI but copyleft); Redis Stack modules (JSON, Search, Vector Sets) folded into core ([Redis blog](https://redis.io/blog/agplv3/), [InfoQ](https://www.infoq.com/news/2025/05/redis-agpl-license/))
 - **Distros' verdict (irreversible)**: Fedora 41 replaced Redis with Valkey, Arch moved Redis to AUR, Debian + openSUSE classified post-2024 Redis as non-free; the AGPLv3 reversal did not undo this
- **2026 production weight (named adopters, multi-source verified)**:
 - **AWS ElastiCache for Valkey 8.0/8.1/8.2** (default since Nov 2024, [AWS blog](https://aws.amazon.com/blogs/database/amazon-elasticache-version-8-0-for-valkey-brings-faster-scaling-and-improved-memory-efficiency/))
 - **GCP Memorystore for Valkey 9.0 GA** ([GCP blog](https://cloud.google.com/blog/products/databases/memorystore-for-valkey-9-0-is-now-ga))
 - Oracle OCI Cache, DigitalOcean Managed Valkey, Aiven, Snap, Ericsson
 - **MaiCoin** crypto exchange — public migration case study Redis→Valkey ([AWS](https://aws.amazon.com/blogs/database/maicoin-case-study-blue-green-upgrade-from-amazon-elasticache-redis-to-valkey/))
 - **BullMQ** project ships its complete test suite against Valkey ([BullMQ blog](https://bullmq.io/articles/redis/top-redis-alternatives-2025/))
- **Postgres-first paradigm (the credible alternative we deliberately did NOT pick)**:
 - **Rails 8 (October 2024)** adopted "Solid stack" as default — Solid Queue (jobs), Solid Cache, Solid Cable (pub/sub) all backed by PostgreSQL, no Redis dependency
 - **Laravel 11** ships database-as-default for sessions/cache/queue
 - Node.js equivalents: **pg-boss** (queue, mature 8 years), `@nestjs/throttler` Postgres adapter, `lru-cache` in-process for cache, `pg_advisory_lock` for distributed locks, `LISTEN/NOTIFY` for pub/sub
 - **Why eliminated for our context**: the Node.js / NestJS ecosystem has NOT pivoted (BullMQ remains gold standard, NestJS official modules assume Redis) — choosing Postgres-first means swimming against ecosystem current; pg-boss has less battle-testing than BullMQ at scale; in-process LRU breaks the moment we go multi-process (anti-future-flexibility); Hire-ability of "Redis knowledge" >> "pg-boss + advisory_lock + LISTEN/NOTIFY pattern" — Postgres-first is the right call when an ecosystem has pivoted (Rails 8) but the Node.js ecosystem in 2026 has not. **Documented as re-evaluation trigger.**
- **2025 Valkey CVE parade (acknowledged honestly)**:
 - **CVE-2025-49844 "RediShell"** — CVSS 10.0 use-after-free in Lua scripting ([webpronews summary](https://www.webpronews.com/valkey-under-siege-a-wave-of-critical-cves-exposes-the-hidden-risks-of-open-source-in-memory-data-stores/))
 - CVE-2025-30156 / 30157 — authenticated crash + heap overflow
 - CVE-2025-32023 — HyperLogLog OOB write
 - CVE-2026-21863 — cluster-bus DoS
 - **Mitigation**: pin tested version (≥ 8.1 with all 2025 CVEs patched), bind to internal Docker network only (NEVER public 6379), `requirepass` + ACL enabled, monitor [valkey-io/valkey advisories](https://github.com/valkey-io/valkey/security)
- **OLS in production** uses **Redis 7.4.1** — pre-fork lineage, predates the license drama. Migration path OLS → Valkey 8.x is straightforward (drop-in RESP wire compatibility) but **out of scope for this AgDR**; OLS team decides their own migration cadence.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Valkey** (LF, BSD-3) | OSI-aligned BSD-3-Clause; multi-vendor LF governance (AWS + Ericsson + Google + Oracle + Snap maintainers) eliminating rug-pull risk; 100% RESP-compatible — `ioredis`, BullMQ, `@nestjs/throttler`, the Passport `connect-redis` session store all work unchanged; AWS ElastiCache 8.x default + GCP Memorystore 9.x GA + every Linux distro default; full Sentinel + Cluster + TLS + RDB + AOF; official `valkey/valkey` Docker image; mature `oliver006/redis_exporter` Prometheus integration | Forked from Redis 7.2.4 (so Redis 8 features lag — but most NestJS workloads don't need them); 2025 CVE parade requires patch discipline; LF governance only 2 years old (since March 2024) |
| Redis 8.0+ (AGPLv3 / RSALv2 / SSPLv1 triple) | OSI-recognized AGPLv3 option; Redis Stack modules (JSON, Search, Vector Sets) integrated; mature ecosystem | **AGPLv3 is OSI but copyleft** — many B2B SaaS legal teams ban AGPL in vendor questionnaires (SOC2 friction); RSALv2 ambiguity ("managed service" wording) creates lawsuit-risk for multi-tenant SaaS; **3 license changes in 7 years** = trust deficit; distros already migrated to Valkey and AGPLv3 reversal did not reverse those decisions |
| Microsoft Garnet (.NET, MIT) | Genuine MIT, Microsoft engineering, claimed 10× perf on small-key workloads | **Almost no production users outside Microsoft** ([github.com/microsoft/garnet/issues/114](https://github.com/microsoft/garnet/issues/114));.NET runtime adds RAM baseline; Lua scripting absent, streams partial, modules incompatible (alien.NET assembly model); module ecosystem (RedisJSON / RediSearch / RedisBloom) does not work; lethal asymmetry for B2B SaaS — zero StackOverflow answers when bugs hit |
| Dragonfly (BSL 1.1) | Multi-threaded redesign, claimed throughput leadership | **BSL 1.1 = NOT OSI-approved** ([dragonflydb license page](https://www.dragonflydb.io/docs/about/license)) — fails our license_osi: true constraint outright; converts to Apache after 4 years; "managed service" restriction creates the same B2B SaaS ambiguity as Redis RSALv2 |
| KeyDB (BSD-3, ex-Snap) | Multithreaded Redis fork, BSD license | **Effectively dead** — lead maintainer left Snap Jan 2025, [issue #895 "Goodbye"](https://github.com/Snapchat/KeyDB/issues/895), CVE-2025-49844 + CVE-2025-32023 unpatched as of late 2025 ([#919](https://github.com/Snapchat/KeyDB/issues/919), [#963](https://github.com/Snapchat/KeyDB/issues/963)); recommending KeyDB in 2026 = malpractice | <!-- # agdr-skip-url-check -->
| Tendis / Memurai | (Tendis = Tencent Redis fork, Memurai = Windows port) | Both irrelevant for Linux/OVH Docker stack |
| Postgres-first (no in-memory store, use Postgres for everything) | Single storage = single backup + single audit + single CVE feed; Rails 8 + Laravel 11 default since 2024; reduces SOC2 audit complexity | **Node.js / NestJS ecosystem has not pivoted** — BullMQ + `@nestjs/bullmq` + `@nestjs/throttler` Redis-default + ioredis remain dominant; pg-boss less battle-tested than BullMQ; `lru-cache` in-process breaks at multi-process; `LISTEN/NOTIFY` ceiling ~1k subs/s; Hire-ability inferior; documented as re-evaluation trigger if Node.js ecosystem pivots |
| Managed services (AWS ElastiCache / GCP Memorystore / Upstash / Aiven) | Zero ops, native HA, native TLS, native backups | SaaS — clash with self-hosted posture; cost-model paid; eliminated by `free-self-host` constraint |

## Decision

Chosen: **Valkey** (current stable v9.x line via the official `valkey/valkey:8-alpine` or `valkey/valkey-bundle` Docker image), because (1) **strict license_osi alignment**: BSD-3-Clause is unambiguous OSI, no copyleft ambiguity, no triple-license complexity, no "managed service" restriction worry, multi-vendor LF governance eliminating rug-pull risk; (2) **NestJS ecosystem alignment is decisive**: `@nestjs/bullmq` + `@nestjs/throttler` + `ioredis` + the Passport `connect-redis` session store all assume RESP wire protocol — Valkey is 100% drop-in via the same protocol, **zero NestJS code changes for any layer that uses Redis-pattern**; (3) **2026 industry standard validated by every authority angle**: AWS ElastiCache 8.x default, GCP Memorystore 9.x GA, Oracle OCI Cache, DigitalOcean, Aiven, Snap, Ericsson production; Fedora 41 + Debian + Arch + openSUSE distro defaults; BullMQ project tests against Valkey; (4) **Redis 8 AGPLv3 reversal did not reverse the migration**: distros, hyperscalers, BullMQ, and the OSS community in general did not migrate back from Valkey to Redis 8 — the 14-month rug-pull history left a trust deficit that B2B SaaS procurement teams remember; (5) **Postgres-first paradigm explicitly considered and deliberately not chosen**: Rails 8 + Laravel 11 pivoted but the Node.js / NestJS ecosystem in 2026 has not — choosing Postgres-first means swimming against the ecosystem current with less battle-tested tools (pg-boss vs BullMQ) and less hire-ability; documented as re-evaluation trigger; (6) **CVE concerns are real but managed**: 2025 CVE parade (RediShell CVSS 10) requires patch discipline + internal-network-only binding + auth — exact same posture we'd apply to any internet-exposed daemon; (7) **OLS continuity preserved** (OLS uses Redis 7.4.1, Valkey is wire-compatible drop-in for the future migration); (8) **Garnet eliminated** by zero external production users +.NET ecosystem foreignness + module incompatibility; **Dragonfly eliminated** by BSL non-OSI; **KeyDB eliminated** by abandonment + unpatched 2025 CVEs; **managed services eliminated** by `free-self-host` constraint; (9) **trade-offs accepted**: 2025 CVE parade (mitigated by patch discipline + network binding), LF governance only 2 years old (mitigated by 5-vendor maintainer base), Redis 8 modules lag (mitigated by Valkey 9 official JSON / Bloom / vector modules + general ecosystem direction).

This AgDR fixes the **in-memory key-value store, queue and cache backend**. Detailed configuration (persistence mode AOF vs RDB, eviction policy, max memory, password material from OVH Secret Manager, ACL setup, TLS via Caddy or stunnel, monitoring exporter wiring, Sentinel-vs-standalone choice) follows the **official Valkey documentation** at implementation time. Specific consumer AgDRs (BullMQ for jobs, `@nestjs/throttler` for rate limiting, NestJS cache for application caching) come as future individual decisions on top of this Valkey foundation.

## Consequences

- All paved-road projects deploy **Valkey** (current stable major v9.x line) as the canonical in-memory store via the official `valkey/valkey:8-alpine` or `valkey/valkey-bundle` Docker image (NOT the Redis Inc. images).
- **Default configuration** (paved-road baseline, tunable per project):
 - **Persistence**: AOF every 1s (`appendfsync everysec`) for crash-safety on session/queue data
 - **Maxmemory + eviction**: `maxmemory 1gb`, `maxmemory-policy allkeys-lru` (tune per project)
 - **Auth**: `requirepass` from OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) at container start, ACL enabled for per-service users (auth-service, queue-worker, cache-reader)
 - **Network**: bound to internal Docker network only, **NEVER public-facing port 6379** — RediShell-class RCEs require unauthenticated network access; this binding eliminates that attack surface
 - **TLS**: in-cluster TLS via stunnel sidecar OR direct via Valkey native TLS (preferred when stable)
- **Connection pattern from NestJS**:
 - `ioredis` is the canonical Node.js client (works unchanged on Valkey)
 - Connection string sourced from OVH Secret Manager at container start
 - Connection retry / reconnect handled by ioredis defaults
- **Monitoring**: `oliver006/redis_exporter` Prometheus exporter (officially supports Valkey 7/8/9 — [repo](https://github.com/oliver006/redis_exporter)). Grafana panels include: hit rate, eviction rate, memory usage, latency p99, connection count, CPU. Alerts on (a) memory > 80% maxmemory, (b) hit rate degradation, (c) replication lag if Sentinel is deployed, (d) AOF rewrite duration. Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).
- **Patch discipline**: Valkey CVE feed monitored via [valkey-io/valkey/security](https://github.com/valkey-io/valkey/security); minor updates applied within 7 days for CVSS ≥ 7, immediate for CVSS ≥ 9. Pin to specific patch tag in Compose file, NOT `latest`.
- **HA posture**: **Sentinel deferred until measurably needed** — single Valkey instance is the paved-road default for early-stage SaaS. Re-evaluate when (a) downtime SLA tightens past 99.9%, (b) traffic patterns make multi-replica caching valuable, (c) team grows past B2B SaaS with on-call rotation.
- **OLS migration is optional and out of scope** — OLS currently uses Redis 7.4.1; the OLS team decides timing of any migration to Valkey (the migration is straightforward via RESP wire compatibility — same client code, same protocol).
- **Future companion AgDRs that build on this foundation** (will be debated and written individually per the workflow rule, not here):
 - **AgDR for background jobs** = likely BullMQ + `@nestjs/bullmq` (default Node.js queue gold standard)
 - **AgDR for rate limiting** = likely `@nestjs/throttler` with Valkey storage adapter
 - **AgDR for application cache** = likely `cache-manager` / `@nestjs/cache-manager` with Valkey store
 - Each of these is its own AgDR, debated with sourced research, not pre-decided here
- **Detailed configuration** follows the **official Valkey documentation** at implementation time.
- **Re-evaluation triggers** for moving to Postgres-first / other:
 - **The Node.js / NestJS ecosystem itself pivots Postgres-first** — i.e. NestJS officially deprecates `@nestjs/bullmq` in favor of a database-backed queue, BullMQ project loses momentum, pg-boss adoption surpasses BullMQ in npm downloads → re-evaluate Postgres-first
 - **Redis Inc. unambiguously commits to AGPLv3 with a SaaS carve-out** for B2B vendor questionnaires → re-evaluate Redis 8+ as candidate
 - **Critical Valkey CVE pattern emerges** (e.g. 3+ CVSS 9+ in 12 months without timely fix) → re-evaluate Garnet at maturity OR Postgres-first migration
 - **Linux Foundation governance changes** (major maintainer exodus from Valkey, vendor consolidation) → re-evaluate; Garnet becomes credible if MS adoption widens
 - **Workload exceeds single-VPS RAM** (~46 GB) → trigger Sentinel-vs-Cluster decision, NOT a tool re-pick; Valkey clusters at any scale we'd need
- **Migration path** if superseded: Valkey speaks RESP wire protocol; migration to any other RESP-compatible backend (Redis 8 commercial, Garnet, KeyDB) = `valkey-cli --rdb` dump + import elsewhere, no application code changes. Migration to Postgres-first = significant code changes (rewrite job queue, cache, sessions, throttler) but bounded — weeks of work, not months.

## Baseline & Deviations

**Baseline:** [Valkey documentation](https://valkey.io/topics/) + [Valkey configuration reference](https://valkey.io/topics/config/) — **Accessed:** 2026-05-12 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20260428061543/https://valkey.io/topics/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Persistence | Vendor default RDB snapshots only (no AOF) | AOF `appendfsync everysec` enabled | Session/queue/lock data must survive crash with ≤1s loss; RDB-only loses minutes |
| Max memory + eviction | Vendor default `maxmemory 0` (unlimited), `maxmemory-policy noeviction` | `maxmemory 1gb` + `maxmemory-policy allkeys-lru` | `noeviction` causes OOM on cache workloads; vendor defaults assume operator-set bounds |
| Auth | Vendor default no auth (`requirepass` empty) | `requirepass` mandatory + ACL per-service users (auth-service, queue-worker, cache-reader) | Default-open Valkey + RediShell-class RCEs = catastrophic; vendor accepts open auth |
| Network binding | Vendor default `bind 127.0.0.1 -::1` (localhost), `protected-mode yes` | Internal Docker network only, NEVER public 6379 | Container network model requires explicit binding; default binds would break Compose networking |
| TLS | Vendor docs treat TLS as opt-in | In-cluster TLS via stunnel sidecar OR native Valkey TLS when stable | Defense-in-depth on a credential-carrying daemon; vendor leaves TLS optional |
| HA | Vendor docs cover standalone, Sentinel, Cluster as equal options | Single instance default; Sentinel deferred until measurably needed | Operational simplicity at pre-PMF B2B SaaS scale; vendor leaves topology to operator |
| Patch cadence | Vendor docs do not prescribe patch cadence | CVSS≥9 immediate, CVSS≥7 within 7 days; pin patch tag (NOT `latest`) | 2025 CVE parade (RediShell CVSS 10) requires explicit discipline; vendor leaves it to operator |

## Artifacts

- This AgDR
- Valkey official site: <https://valkey.io>
- Valkey GitHub (BSD-3-Clause, LF governance): <https://github.com/valkey-io/valkey>
- Valkey 2024 launch announcement (Linux Foundation): <https://www.linuxfoundation.org/press/linux-foundation-launches-open-source-valkey-community>
- Valkey "2024 Year of Valkey" retrospective: <https://valkey.io/blog/2024-year-of-valkey/>
- Valkey-bundle docs (official JSON / Bloom / Search / Vector modules): <https://valkey.io/topics/valkey-bundle/>
- AWS ElastiCache for Valkey 8.0 GA: <https://aws.amazon.com/blogs/database/amazon-elasticache-version-8-0-for-valkey-brings-faster-scaling-and-improved-memory-efficiency/>
- AWS ElastiCache Valkey 8.1 (2025-07): <https://aws.amazon.com/about-aws/whats-new/2025/07/amazon-elasticache-valkey-8-1/>
- AWS MaiCoin Redis→Valkey case study: <https://aws.amazon.com/blogs/database/maicoin-case-study-blue-green-upgrade-from-amazon-elasticache-redis-to-valkey/>
- GCP Memorystore for Valkey 9.0 GA: <https://cloud.google.com/blog/products/databases/memorystore-for-valkey-9-0-is-now-ga>
- Fedora 41 — Replace Redis with Valkey: <https://fedoraproject.org/wiki/Changes/Replace_Redis_With_Valkey>
- Linuxiac — Arch replaces Redis with Valkey: <https://linuxiac.com/arch-says-goodbye-to-redis-adopts-valkey/>
- Percona — Choosing Redis vs Valkey: <https://www.percona.com/blog/choosing-the-right-key-value-store-redis-vs-valkey/>
- BullMQ — Valkey performance benchmarks (BullMQ tests against Valkey): <https://bullmq.io/articles/benchmarks/valkey-performance-across-versions/>
- BullMQ — Top Redis alternatives 2025: <https://bullmq.io/articles/redis/top-redis-alternatives-2025/>
- oliver006/redis_exporter — supports Valkey 7/8/9: <https://github.com/oliver006/redis_exporter>
- Redis Inc. license change announcement (2024-03-20): <https://redis.io/blog/redis-adopts-dual-source-available-licensing/>
- Redis 8.0 AGPLv3 reversal (2025-05-01): <https://redis.io/blog/agplv3/>
- InfoQ — Redis license change coverage: <https://www.infoq.com/news/2024/03/redis-license-open-source/>
- Simon Willison — Redis is open source again (AGPLv3 nuance): <https://simonwillison.net/2025/May/1/redis-is-open-source-again/>
- 2025 Valkey CVE summary (CVE-2025-49844 RediShell, etc.): <https://www.webpronews.com/valkey-under-siege-a-wave-of-critical-cves-exposes-the-hidden-risks-of-open-source-in-memory-data-stores/>
- Postgres-first paradigm reference (Rails 8 / Laravel 11 context, considered alternative): <https://dev.to/polliog/making-redis-optional-why-im-pivoting-to-a-postgres-first-architecture-and-why-chose-valkey-as-4m0i>
- pg-boss (Postgres-first Node.js queue, considered alternative): <https://github.com/timgit/pg-boss>
- Microsoft Garnet (considered alternative): <https://github.com/microsoft/garnet>
- DragonflyDB BSL license (eliminated by license_osi: false): <https://www.dragonflydb.io/docs/about/license>
- KeyDB end-of-life (Snapchat/KeyDB issue #895): <https://github.com/Snapchat/KeyDB/issues/895>
- Related decisions: [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (PostgreSQL — Postgres-first alternative would build on this), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) (Passport — uses Valkey for session storage), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (Valkey password material via OVH Secret Manager), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (license_osi conformance — the lens that disqualified Redis post-2024 and Dragonfly)
- OLS reference: OLS (OLS uses Redis 7.4.1 — paved road has since superseded Redis with Valkey post-2024 license drama; OLS migration optional and out of scope, RESP wire-compatible drop-in)
