---
id: AgDR-0094
timestamp: 2026-05-06T06:30:00Z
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
    config: templates/backend/apps/api/src/modules/bullmq/bullmq.module.ts
    sha256: 71c2ac50b831214434e30352f1b813986558305c1d3d125594166b2ee1efeee4
---

# BullMQ as the background job and queue library

> In the context of a NestJS + Valkey paved-road needing background-job/queue infrastructure, where BullMQ is TS-native Valkey-backed queue library with first-class NestJS integration, I decided BullMQ as the background job and queue library, to achieve TS-native job-queue with retries, priorities, and rate-limit, accepting BullMQ's Valkey/Redis dependency.

## Context

- **NestJS background job needs** on the paved road:
 - **Email queueing** — outbound transactional email via Infomaniak SMTP ([AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md)) MUST go through a queue, never block the HTTP request thread on a third-party SMTP call (auth flow latency would suffer)
 - **Webhook processing** — incoming webhooks acknowledged at HTTP layer, processed async with retry-with-backoff
 - **Batch operations** — PDF generation, CSV exports, bulk imports, RGPD data export / deletion
 - **Scheduled cron-like jobs** — daily cleanup, weekly reports, RGPD retention enforcement, periodic external sync
 - **Retries-with-backoff** — calls to external APIs (Stripe, etc.) that may fail transiently
- **Infrastructure already in place** ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)): Valkey is deployed as the canonical in-memory store for sessions, cache, locks. Any Redis-protocol queue (BullMQ, Bee-Queue) reuses this infrastructure with zero new daemon, zero new backup target, zero new monitoring surface.
- **NestJS official guidance** ([docs.nestjs.com/techniques/queues](https://docs.nestjs.com/techniques/queues)): the official NestJS docs recommend BullMQ for new projects and explicitly state that the legacy `@nestjs/bull` module is in maintenance-only mode. The `@nestjs/bullmq` package is shipped by the NestJS core team and tracks NestJS 11 compatibility.
- **Architectural coherence with [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)**: the in-memory store decision explicitly chose **Valkey** over the **Postgres-first paradigm** (Rails 8 / Laravel 11 default since 2024) because the Node.js / NestJS ecosystem has NOT pivoted Postgres-first (BullMQ remains gold standard, NestJS official modules assume Redis). **Choosing pg-boss / Graphile Worker here for jobs would directly contradict that AgDR-0091 reasoning** — if we pivot to Postgres for jobs, we should revisit AgDR-0091 to drop Valkey entirely. Cohérence demands BullMQ.
- 2026 ecosystem signals (cross-checked, multiple independent agents):
 - **BullMQ** (Taskforce.sh, MIT) — Redis-protocol queue, TypeScript-first, ~4.5M weekly npm downloads (10× pg-boss). Active 2026 releases (5.76.x). Features: delayed jobs (ms precision), cron/repeatable, priorities, exponential retries, DLQ, parent/child Flows, concurrency control, rate limiting. Production adopters: **Cal.com, Medusa, MoonPay, Novu, Vendure, ToolJet, Twenty, Microsoft Lage, Immich** ([bullmq.io adopters](https://bullmq.io/)). Pro tier ($95-139/mo) gates `groups`, `observable processors`, `batches` — OSS feature-complete for our use cases.
 - **`@nestjs/bullmq`** (official NestJS module) — actively published, NestJS 11 compatible, Fastify-compatible.
 - **`@nestjs/bull`** (legacy, Bull v3) — explicitly in maintenance-only per NestJS docs, **avoid for greenfield**.
 - **Bee-Queue** (older Redis-based, MIT) — no release in ~2 years (last 1.7.1), no TypeScript-first ergonomics, no parent/child jobs, no native cron, no rate limiting worth the name. **Eliminated by abandonment signal.**
 - **pg-boss** (Postgres-based, MIT, single-maintainer Tim Jones / Dalibo) — v12.18.2 released May 2026, active. Features: cron, retries, DLQ, priorities, exactly-once via SKIP LOCKED, rate limiting. **Throughput ceiling ~100-200 jobs/s** before lock contention; HN report of startup migrating off at ~2-5k/min ([HN #46614277](https://news.ycombinator.com/item?id=46614277)). **Architectural inconsistency with [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)** — eliminated unless we revisit Valkey decision.
 - **Graphile Worker** (Postgres-native, MIT) — same throughput ceiling as pg-boss, same architectural inconsistency, plus 0.x versioning (minor releases require code changes), bus factor 1 (Benjie + sponsors), now has Worker Pro tier (same two-tier signal as BullMQ).
 - **Inngest** (workflow orchestrator) — **server is SSPL (NOT OSI-approved)**, fails our `license_osi: true` constraint outright. Apache 2.0 only on SDKs. Eliminated.
 - **Trigger.dev v3** (workflow orchestrator, Apache-2.0) — vendor explicitly admits self-hosting "for evaluation purposes" and "won't result in a production-ready deployment" ([trigger.dev/docs/self-hosting](https://trigger.dev/docs/self-hosting/overview)); v4 rewritten because v3 self-host was painful → adopting now means being early adopter on rewrite. **Wrong scope** for "send email + cron cleanup" — workflow orchestrators are designed for durable multi-step long-running flows.
 - **Temporal** — workflow orchestrator requiring Cassandra/Postgres cluster + Elasticsearch + 4 service components. Documented "8 engineering-months/year of maintenance" for self-hosted ([ZenML](https://www.zenml.io/blog/temporal-alternatives)). **Massive impedance mismatch** for our scale.
- **Documented BullMQ production scars** (acknowledged honestly):
 - Stuck workers: [#3289](https://github.com/taskforcesh/bullmq/issues/3289) (June 2025), [#2466](https://github.com/taskforcesh/bullmq/issues/2466) (March 2024)
 - Duplicate scheduler tasks during crash-loop restarts: [#2876](https://github.com/taskforcesh/bullmq/issues/2876) (October 2024)
 - Delayed jobs stuck indefinitely: [#1656](https://github.com/taskforcesh/bullmq/issues/1656)
 - Heartbeat-based stalled-job detection re-runs long-CPU jobs as duplicates → mitigation: idempotent job handlers + Sentry-cron-style "did this job complete in N minutes" monitors
- **BullMQ Pro tier** ([docs](https://docs.bullmq.io/bullmq-pro/introduction)) gates `groups`, `observable processors`, `batches` at $95/mo or $995/yr. **None of these features are needed for our paved-road use cases**. The Pro tier exists since 2022, OSS continues active maintenance (5.76.x in 2026). **Re-evaluation trigger explicitly documented** if Pro tier starts gating OSS-essential features (cron, retries, DLQ, priority).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **BullMQ + `@nestjs/bullmq`** | NestJS official recommendation; ~4.5M weekly npm dl (10× pg-boss); production adopters Cal.com / Medusa / MoonPay / Novu / Vendure / ToolJet / Twenty; reuse existing Valkey ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)) → zero new infra; MIT license; OSS feature-complete for our use cases (delayed, cron, priorities, retries-with-backoff, DLQ, Flows, rate limiting); Bull Board OSS admin UI; community Prometheus exporter | BullMQ Pro tier exists ($95-139/mo for `groups`, `observables`, `batches`) — currently OSS-essential features not gated, but rug-pull-watch warranted; documented stuck-job issues require proactive monitoring; at-least-once delivery (mitigated by idempotent job design) |
| `@nestjs/bull` (legacy) | Existed historically | **NestJS docs say "in maintenance mode, focusing on bug fixes"** — avoid for greenfield |
| Bee-Queue | Simpler API; battle-tested at Mixmax | **No release in ~2 years**; no TypeScript-first ergonomics; no parent/child jobs; no native cron; no meaningful rate limiting; eliminated by abandonment signal |
| pg-boss | MIT, no Redis dependency, transactional enqueue (consistency garantie); Postgres-only stack reduction | **Architectural inconsistency with [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)** (which chose Valkey explicitly against Postgres-first paradigm); throughput ceiling ~100-200 jobs/s; bus factor 1 (Tim Jones); polling tax on Postgres; choosing pg-boss here = revisit AgDR-0091 entirely (not what we want now) |
| Graphile Worker | Postgres-native, sub-3 ms latency, MIT | Same throughput ceiling as pg-boss; same architectural inconsistency with AgDR-0091; 0.x versioning still; bus factor 1 (Benjie); Worker Pro tier launched (same two-tier signal) |
| Inngest | Beautiful DX, durable workflows | **Server is SSPL = NOT OSI-approved**, fails `license_osi: true` constraint; Apache 2.0 only on SDKs; eliminated by license |
| Trigger.dev v3 | Apache-2.0; durable multi-step workflows | Vendor-admitted self-hosting "for evaluation purposes"; v4 rewritten because v3 self-host was painful; **wrong scope** (workflow orchestrator vs job queue) |
| Temporal | Industry-standard workflow orchestration at scale | Cassandra/Postgres cluster + Elasticsearch + 4 services; **8 engineering-months/year self-hosted** per case studies; massive overkill for "send email + cron cleanup"; deterministic-execution constraints (no `Date.now`, no `Math.random` without sandboxed wrappers) hostile to greenfield NestJS |
| `@nestjs/schedule` only (cron, no queue) | Built into NestJS, zero deps | No retry, no DLQ, no async, no priority, no rate limiting — does only one of the 5 use cases (cron); does not replace a queue, complements it |

## Decision

Chosen: **BullMQ via `@nestjs/bullmq`**, backed by the existing Valkey instance ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)), because (1) **NestJS official guidance is unambiguous** — `@nestjs/bullmq` is the NestJS-team-shipped wrapper; the legacy `@nestjs/bull` is explicitly in maintenance-only mode; this is the "officially blessed path" for NestJS 11; (2) **2026 industry standard for Node.js queues**: ~4.5M weekly npm downloads vs ~420k pg-boss vs ~196k Graphile Worker — an order of magnitude lead — with named B2B SaaS production adopters (Cal.com, Medusa, MoonPay, Novu, Vendure, ToolJet, Twenty, Microsoft Lage, Immich); (3) **architectural coherence with [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)**: that AgDR explicitly justified Valkey over Postgres-first by noting "the Node.js / NestJS ecosystem has NOT pivoted Postgres-first" — choosing pg-boss / Graphile here would directly contradict that reasoning and force a revisit of [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md); cohérence demands BullMQ; (4) **zero new infrastructure**: Valkey is already deployed for sessions/cache/locks — adding BullMQ as a consumer of the same backend means no new daemon, no new backup target, no new monitoring surface; (5) **OSS feature-complete for our use cases**: delayed jobs, repeatable cron, priorities, exponential retries, DLQ, parent/child Flows, concurrency control, rate limiting — all in OSS tier; the Pro tier gates `groups`, `observable processors`, `batches` (none required for our paved-road needs); (6) **MIT licence** clean OSI; (7) **`@nestjs/bull` (legacy) eliminated** by maintenance-only status; **Bee-Queue eliminated** by ~2-year release silence; **pg-boss / Graphile Worker eliminated** by architectural inconsistency with [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) AND throughput ceiling; **Inngest eliminated** by SSPL non-OSI server; **Trigger.dev v3 eliminated** by vendor-admitted "not production-ready" self-host + wrong scope (workflow orchestrator); **Temporal eliminated** by 8-engineering-months/year operational cost + scope overkill; (8) **trade-offs accepted**: BullMQ Pro tier exists (re-evaluation trigger documented if it gates OSS-essential features), documented stuck-job issues (mitigated by Sentry-cron-style monitoring + idempotent job handlers), at-least-once delivery (mitigated by idempotent job design — universal queue discipline regardless of tool).

This AgDR fixes the **background job and queue library** (BullMQ via `@nestjs/bullmq`) AND requires every paved-road project to wrap its job dispatch behind a thin `JobService` interface (~50 lines) so a future swap (to pg-boss / other) requires no application code refactor. Detailed configuration (queue names, worker concurrency, retry strategies, rate limits, Bull Board mounting, Prometheus exporter wiring, dead-letter queue handling, idempotency key design) follows the **official BullMQ documentation** and the patterns documented in this AgDR's Consequences section.

## Consequences

- All paved-road projects use **BullMQ** (current stable major v5.x line) via the official **`@nestjs/bullmq`** module, backed by the existing Valkey instance ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)).
- **Mandatory `JobService` abstraction layer** (~50 lines) wrapping BullMQ — every paved-road project ships a `src/jobs/job.service.ts` interface (`enqueue(name, payload, options)`, `defineHandler(name, handler)`) with a BullMQ implementation. Rationale: future migration (e.g. to pg-boss if AgDR-0091 ever revisits in favor of Postgres-first) requires no application code refactor — only a new `JobService` implementation. **Discipline non-negotiable.**
- **Default queue layout** (paved-road baseline, tunable per project):
 - `email-out` — outbound transactional email (consumes Infomaniak SMTP via [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md))
 - `webhook-in` — incoming webhook processing
 - `webhook-out` — outbound webhook delivery to customer endpoints
 - `batch` — PDF generation, exports, imports, RGPD DSAR processing
 - `cron` — scheduled tasks (daily cleanup, weekly reports, RGPD retention)
 - `external-api-retry` — retry-with-backoff for transient external API failures
- **Default per-queue configuration**:
 - **Concurrency**: `email-out` = 5, `webhook-out` = 10, `batch` = 2 (CPU-bound), `cron` = 1, others = 5
 - **Retries**: `attempts: 5`, `backoff: { type: 'exponential', delay: 1000 }` (1s, 2s, 4s, 8s, 16s)
 - **Removal**: `removeOnComplete: 1000`, `removeOnFail: 5000` (keep recent for inspection)
 - **Dead-letter queue**: failed jobs after `attempts` exhausted → DLQ for manual review
 - **Idempotency**: every job handler MUST be designed idempotent — at-least-once delivery is the queue contract; jobs that mutate state (send email, charge card) must check a deduplication key in Postgres
- **Admin UI**: **Bull Board** ([github.com/felixmosh/bull-board](https://github.com/felixmosh/bull-board)) mounted at `/admin/jobs` behind Caddy edge auth ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) + the RolesGuard/CASL admin check (Passport, [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)).
- **Monitoring**: community Prometheus exporter ([github.com/wahyd4/bullmq-exporter-go](https://github.com/wahyd4/bullmq-exporter-go) or NestJS-side instrumentation via `prom-client`). Grafana panels: jobs/sec by queue, failure rate by queue, queue depth, processing latency p99, worker count, stuck jobs > 5 min. Alerts on: failure rate > 5% sustained, queue depth > N pending, stuck jobs > 0, worker count = 0. Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)). <!-- # agdr-skip-url-check -->
- **Sentry-cron-style monitoring** for cron jobs — every scheduled job pings Better Stack Heartbeats / Healthchecks.io / our own Postgres heartbeat table on completion; alert if expected ping doesn't arrive within deadline. **Catches stuck-jobs class of bugs** documented in BullMQ issues #2466, #2876, #3289, #1656.
- **Connection pattern**: BullMQ shares the Valkey connection pool with sessions/cache via `ioredis` reuse. Configure Valkey ACL with a dedicated user `bullmq-worker` (read/write on `bull:*` key prefix only).
- **Hardening**: BullMQ jobs run as the NestJS app user, no root. Job payloads MUST NOT contain secrets in cleartext (use OVH Secret Manager references). Job metadata logged to Loki ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) with sensitive fields redacted.
- **Detailed configuration** follows the **official BullMQ documentation** at implementation time.
- **Re-evaluation triggers** for moving away from BullMQ:
 - **BullMQ Pro starts gating OSS-essential features** (cron, retries, DLQ, priority, basic concurrency) → migrate to pg-boss + revisit [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Postgres-first becomes coherent)
 - **BullMQ changes license away from MIT** (e.g. AGPL-3.0, RSALv2) → migrate
 - **Stuck-jobs / consistency bugs become a recurring incident pattern** despite mitigations (Sentry-cron monitoring, idempotency, version pinning) → consider Trigger.dev v4 if self-host stabilizes, OR revisit pg-boss + AgDR-0091
 - **Job throughput sustained > 2,000/s** (well beyond paved-road expected scale) → consider Dragonfly instead of Valkey (BullMQ-compatible) — but this changes [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Dragonfly is BSL non-OSI, would force exception)
 - **Need durable multi-step workflows with human approval / long-running orchestration (>1h)** → reconsider Trigger.dev v4 self-hosted (Apache 2.0)
 - **Decision to drop Valkey entirely** ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) reversed in favor of Postgres-first) → switch to pg-boss
 - **SOC2 audit explicitly demands exactly-once delivery semantics** at the queue layer (rather than idempotent handlers) → pg-boss becomes more attractive
- **Migration path** if superseded: thanks to the mandatory `JobService` abstraction (~50 lines), migration to pg-boss / Trigger.dev / other = swap implementation behind the interface, no application code refactor. **Bounded migration, days not weeks.**

## Baseline & Deviations

**Baseline:** [BullMQ documentation](https://docs.bullmq.io) + [NestJS Queues documentation](https://docs.nestjs.com/techniques/queues) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515095848/https://docs.bullmq.io/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `JobService` abstraction | BullMQ docs show direct `new Queue` / `new Worker` usage everywhere | Mandatory thin `JobService` wrapper (~50 lines) per project | Bounded migration if [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) ever flips Postgres-first; vendor does not prescribe any abstraction |
| Retries | BullMQ default `attempts: 1`, no backoff | `attempts: 5`, `backoff: { type: 'exponential', delay: 1000 }` | External APIs require resilience to transient failures; vendor default essentially disables retries |
| Job retention | BullMQ default keeps all completed/failed jobs forever | `removeOnComplete: 1000`, `removeOnFail: 5000` | Unbounded retention exhausts Valkey memory; vendor default is unsafe at any sustained throughput |
| Concurrency | BullMQ default `concurrency: 1` per worker | Per-queue baseline: `email-out=5`, `webhook-out=10`, `batch=2`, `cron=1` | Tuned per workload shape; vendor default is too low for IO-bound queues |
| Admin UI | Not shipped with BullMQ | Bull Board mounted at `/admin/jobs` behind Caddy + the RolesGuard/CASL admin check (Passport) | Operational visibility is mandatory; vendor leaves the UI choice to operator |
| Stuck-job monitoring | BullMQ docs document `getStalledCount` but no end-to-end pattern | Sentry-cron-style heartbeat per scheduled job + alert on missed deadline | Mitigates documented issues #2466 / #2876 / #3289 / #1656; vendor leaves observability to operator |
| Idempotency | BullMQ docs note at-least-once delivery semantics but do not enforce idempotent handlers | Mandatory idempotent handlers with deduplication key in Postgres | Universal queue discipline; vendor cannot enforce it from the library side |

## Artifacts

- This AgDR
- BullMQ official site: <https://bullmq.io>
- BullMQ GitHub (MIT license): <https://github.com/taskforcesh/bullmq>
- BullMQ documentation: <https://docs.bullmq.io>
- `@nestjs/bullmq` npm (NestJS official wrapper): <https://www.npmjs.com/package/@nestjs/bullmq>
- NestJS Queues documentation (official BullMQ recommendation): <https://docs.nestjs.com/techniques/queues>
- BullMQ adopters page (Cal.com / Medusa / MoonPay / Novu / Vendure / ToolJet / Twenty): <https://bullmq.io/>
- Bull Board (OSS admin UI): <https://github.com/felixmosh/bull-board>
- BullMQ Pro pricing (re-evaluation trigger reference): <https://docs.taskforce.sh/bullmq-pro>
- Judoscale — Choosing the Right Node.js Job Queue (independent comparison 2026): <https://judoscale.com/blog/node-task-queues>
- BullMQ stuck-job issues (production scars acknowledged honestly): <https://github.com/taskforcesh/bullmq/issues/2466>, <https://github.com/taskforcesh/bullmq/issues/2876>, <https://github.com/taskforcesh/bullmq/issues/3289>, <https://github.com/taskforcesh/bullmq/issues/1656>
- pg-boss (documented supersede target if Postgres-first paradigm wins for Node.js or BullMQ Pro gates OSS): <https://github.com/timgit/pg-boss>
- Trigger.dev v3 self-hosting status (eliminated alternative): <https://trigger.dev/docs/self-hosting/overview>
- Inngest SSPL non-OSI server (eliminated alternative): <https://github.com/inngest/inngest>
- Related decisions: [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (Valkey credentials via OVH Secret Manager), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (job logs to Loki), [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Valkey backend — load-bearing for this decision), [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md) (Infomaniak SMTP — primary consumer of `email-out` queue)
- OLS reference: OLS line 80 (`@nestjs/schedule` for cron-only scheduling) — OLS does not yet have a queue layer; paved road introduces BullMQ as the canonical queue + scheduling tool; OLS migration optional and out of scope
