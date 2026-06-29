---
id: AgDR-0149
timestamp: 2026-05-07T08:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: AGPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/modules/analytics/analytics.module.ts
    sha256: 3e3c7030c0689c31fed55208649cae85a8fc98208283d33f95be62ea7123442c
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'metabase/metabase' }
---

# Metabase self-hosted + Postgres `domain_events` table as the product analytics stack

> In the context of a B2B SaaS paved-road needing product analytics without third-party SaaS, where Metabase self-hosted plus a Postgres domain_events table is OSS analytics stack, I decided Metabase + domain_events as the product analytics stack, to achieve self-hosted analytics with SQL-defined metrics, accepting Metabase operational footprint.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`domain_events` Postgres + Metabase self-hosted** | Zero third-party JS; own 100% data (GDPR + Schrems-free); no ad-blocker loss; Metabase ~40k stars + native funnels; reuses Postgres + JVM; OIDC SSO; Faro stays for RUM with correlation | Build cohort/retention SQL yourself initially (mitigated by Metabase native funnel + dashboards); JVM container ~1GB RAM baseline; AGPL on Metabase (server-side, no distribution = no obligation) |
| PostHog Cloud EU | Mainstream B2B SaaS choice (Supabase/Vercel); funnels + replay + experimentation bundled; Cloud EU Frankfurt | **Schrems III risk via DPF** (PostHog Inc. US Delaware + CLOUD Act); ~30%+ ad-blocker loss on B2B tech audience; third-party JS + CSP complexity; paid past free tier (1M events/mo) |
| PostHog self-hosted | Free MIT | **Self-host effectively dead**: K8s sunsetted Feb 2023; only "Hobby" Docker Compose left, ≤100k events/mo, no SLA, "not for production"; ClickHouse + Kafka + workers incompatible with OVH Docker Compose simplicity |
| Mixpanel / Amplitude | Polished funnels/cohorts | Same Schrems structural problem (US parent); paid; no OSS path |
| Plausible / Umami self-hosted | Cookieless; lightweight; OSS | **Web analytics ≠ product analytics**: no funnels with arbitrary properties, no cohorts, no retention curves, no feature-flag correlation; conflation creates migration cliff |
| RudderStack OSS + warehouse | Owns data; CDP route to ClickHouse/BigQuery; right answer at scale | More infra than PostHog; premature pre-PMF; trip wire documented for Series A+ |
| Faro alone (replace product analytics) | Zero new infra | No funnels/cohorts/retention/replay; Loki retention short + expensive for high-cardinality events; observability ≠ product analytics |
| DIY in-app analytics dashboards | Full control | Reinvents Metabase's funnel/cohort/dashboard UI; burns McKinley tokens |
| Cube.dev semantic layer | Multi-BI consistency | Premature with single Metabase consumer; deferred |

## Decision

Adopt the following stack for product analytics (paved road v1) **because** owning the event stream in Postgres eliminates Schrems III exposure, ad-blocker loss, and third-party JS surface, while Metabase provides the funnel/cohort/retention UI for free without spending McKinley tokens on a heavier stack pre-PMF:

1. **Event source-of-truth: `domain_events` Postgres table**
 - Monthly partitioned via PostgreSQL native declarative partitioning (`PARTITION BY RANGE (occurred_at)`) + pg_partman for rolling retention (default 13 months, then detach + archive to cold storage).
 - Indexed on `(tenant_id, event_name, occurred_at)`.
 - Written via NestJS **transactional outbox pattern** from domain layer (not from frontend tracking) → guarantees consistency with domain mutations + replayability.
2. **Analysis surface: Metabase self-hosted (AGPL-3.0)**
 - Single Docker container, JVM, exposed via Caddy at `metrics.example.com`.
 - Metabase app metadata in dedicated `metabase` schema on the same Postgres instance (AgDR-0083 reuse).
 - **OIDC SSO** via app IdP (no Metabase local accounts).
 - **Data permissions sandboxing on `tenant_id`** for any tenant-scoped dashboard access (matches AgDR-0135 multi-tenant isolation).
3. **RUM stays on Faro** ([AgDR-0129](AgDR-0129-opentelemetry-sdk-setup-via-alloy.md)) — Loki/Tempo for perf/errors. Correlate with `domain_events` via `session_id` on both surfaces. **No third-party product-analytics JS in browser.**
4. **Trip wires documented**:
 - **PostHog Cloud EU adopted ALONGSIDE** (not replacing `domain_events`) if session replay becomes load-bearing for support/UX OR if managed experimentation surface needed.
 - **RudderStack OSS + warehouse** at Series A+ scale when multiple downstream consumers (warehouse, reverse-ETL, marketing) need same event stream.
 - **Cube.dev semantic layer** when a second BI tool joins.

## Consequences

### Schema (Prisma migration excerpt)

```prisma
model DomainEvent {
 id String @id @default(uuid) @db.Uuid
 tenantId String @map("tenant_id") @db.Uuid
 eventName String @map("event_name") @db.VarChar(120)
 actorUserId String? @map("actor_user_id") @db.Uuid
 sessionId String? @map("session_id") @db.VarChar(64)
 properties Json @default("{}")
 occurredAt DateTime @map("occurred_at") @db.Timestamptz(6)

 @@index([tenantId, eventName, occurredAt])
 @@index([occurredAt])
 @@map("domain_events")
}
```

Apply native partitioning + pg_partman in a separate raw SQL migration (Prisma has no declarative partitioning attribute — partitioning is bootstrapped entirely via raw SQL migrations; migration template in `infra/db/migrations/0080_domain_events_partitioning.sql`).

### NestJS outbox emitter (sketch)

```typescript
// src/analytics/domain-events.service.ts
@Injectable()
export class DomainEventsService {
 constructor(private readonly prisma: PrismaService) {}

 async emit(input: {
 tenantId: string;
 eventName: string;
 actorUserId?: string;
 sessionId?: string;
 properties?: Record<string, unknown>;
 tx?: Prisma.TransactionClient;
 }): Promise<void> {
 const client = input.tx ?? this.prisma;
 await client.domainEvent.create({
 data: {
 tenantId: input.tenantId,
 eventName: input.eventName,
 actorUserId: input.actorUserId,
 sessionId: input.sessionId,
 properties: input.properties ?? {},
 occurredAt: new Date(),
 },
 });
 }
}
```

Call inside the same transaction as the domain mutation it describes (outbox guarantee).

### Docker Compose extension

```yaml
services:
 metabase:
 image: metabase/metabase:latest
 restart: unless-stopped
 environment:
 MB_DB_TYPE: postgres
 MB_DB_DBNAME: metabase
 MB_DB_HOST: postgres
 MB_DB_PORT: 5432
 MB_DB_USER: metabase
 MB_DB_PASS: ${METABASE_DB_PASSWORD}
 MB_SITE_URL: https://metrics.example.com <!-- # agdr-skip-url-check -->
 MB_JETTY_PORT: 3000
 depends_on: [postgres]
 networks: [app_net]
 healthcheck:
 test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
 interval: 30s
 timeout: 5s
 retries: 5
```

Caddy snippet:

```caddy
metrics.example.com {
 reverse_proxy metabase:3000
}
```

### Compliance & privacy

- **GDPR**: events controller-side, EU-resident (OVH GRA (Gravelines)/SBG (Strasbourg)), no third-party processor for analytics → no DPA chain, no Schrems exposure, no cross-border transfer.
- **Audit**: Metabase admin actions (dashboard create, permission change) forwarded to AgDR-0136 audit pipeline via Metabase audit log (Pro feature — trip wire if SOC 2 auditor requires it; v1 = log Caddy access + DB-level grant audit).
- **Tenant isolation**: Metabase data sandbox + Postgres `tenant_id` index → no cross-tenant data leak via dashboards.

### Token budget

McKinley innovation tokens spent: **0**. Postgres + JVM + Docker Compose + Caddy already committed. Metabase = segment-boring (~40k stars, ~50k orgs, AGPL-3.0 OSS). `domain_events` table = the most boring possible event store.

## Baseline & Deviations

**Baseline:** [Metabase — Running Metabase on Docker](https://www.metabase.com/docs/latest/installation-and-operation/running-metabase-on-docker) + [Metabase — Configuring the application database](https://www.metabase.com/docs/latest/installation-and-operation/configuring-application-database) + [PostgreSQL — Declarative table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260222143828/https://www.metabase.com/docs/latest/installation-and-operation/running-metabase-on-docker
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Metabase app-DB | Docs show a dedicated Postgres instance for Metabase application metadata | Dedicated `metabase` schema inside the existing single Postgres instance | Aligns with AgDR-0083 one-Postgres ecosystem; covered by WAL-G backups (AgDR-0087) |
| Authentication | Metabase ships local accounts as default; SSO is a Pro feature for SAML | OIDC SSO via app IdP exclusively (no Metabase local accounts) | Prevents credential sprawl; reuses AgDR-0066 auth surface; SOC 2 access-control alignment |
| Data permissions | Metabase docs cover sandboxing as Pro feature for multi-tenant scoping | Mandatory data-permission sandbox on `tenant_id` for every tenant-scoped dashboard | Matches AgDR-0135 multi-tenant isolation guarantees; not optional for paved road |
| Event source-of-truth | No baseline guidance (Metabase is a read layer, not an event store); product-analytics vendors recommend their own SDK | `domain_events` Postgres table written via NestJS transactional outbox from domain layer (no third-party JS) | Owns data (GDPR/Schrems posture per Context); eliminates ad-blocker loss; outbox pattern guarantees consistency with domain mutations |

## Artifacts

- Prisma schema entry: `apps/api/prisma/schema.prisma` (`DomainEvent` model)
- Partitioning migration: `infra/db/migrations/0080_domain_events_partitioning.sql`
- NestJS module: `apps/api/src/analytics/`
- Compose: `infra/compose/metabase.yml` (overlay merged into base `docker-compose.yml`)
- Caddy snippet: `infra/caddy/metrics.caddy`
- Runbook: `docs/runbooks/metabase.md` (OIDC setup, tenant sandbox config, retention rotation)

External sources:

- [Metabase — funnel charts docs](https://www.metabase.com/docs/latest/questions/visualizations/funnel)
- [Metabase — self-service product analytics](https://www.metabase.com/community-posts/self-service-product-analytics)
- [Metabase project homepage (adoption, case studies)](https://www.metabase.com/)
- [PostHog — Sunsetting Helm/K8s support (Feb 2023)](https://posthog.com/blog/sunsetting-helm-support-posthog)
- [PostHog — Self-host disclaimer (Hobby only, not for production)](https://posthog.com/docs/self-host/open-source/disclaimer)
- [PostHog — Cloud EU](https://posthog.com/blog/posthog-cloud-eu)
- [DPF participant record — PostHog Inc.](https://www.dataprivacyframework.gov/participant/2915)
- [DLA Piper — DPF survives first challenge (Latombe, Sept 2025)](https://privacymatters.dlapiper.com/2025/09/eu-u-s-data-privacy-framework-survives-first-challenge/)
- [NOYB — EU-US data transfers, more trouble to come](https://noyb.eu/en/eu-us-data-transfers-time-prepare-more-trouble-come)
- [Paul Graham — Do Things That Don't Scale](https://paulgraham.com/ds.html)
- [pg_partman — declarative partitioning manager](https://github.com/pgpartman/pg_partman)
- [PostgreSQL — declarative table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)
- [Transactional outbox pattern (Microservices.io)](https://microservices.io/patterns/data/transactional-outbox.html)
