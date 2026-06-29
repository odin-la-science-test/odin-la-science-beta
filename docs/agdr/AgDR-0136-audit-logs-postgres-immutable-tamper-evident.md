---
id: AgDR-0136
timestamp: 2026-05-06T19:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/prisma/migrations/00000000000000_audit_and_rls/migration.sql
    sha256: 775bf7e5bd6c79ae74cedceb5417b3bfaa5a4dce81eb8bb59646f1471a65af3e
---

# Audit logs in dedicated Postgres schema — trigger-driven, tamper-evident, GDPR-crypto-shredded

> In the context of a B2B SaaS paved-road needing audit logs for SOC2/GDPR compliance, where a Postgres dedicated schema with trigger-driven append-only writes plus hash-chain tamper evidence is audit-log pattern, I decided Postgres immutable tamper-evident audit logs, to achieve in-DB audit trail with GDPR-compliant retention, accepting Postgres-only audit scope.

## Context

- **Audit logs vs operational logs** (architectural separation):
 - **Operational logs** (Pino → Loki, [AgDR-0128](AgDR-0128-pino-as-logging-stack.md)): high-volume, time-based retention (14-30d), label-based query, ephemeral — for debugging + alerting
 - **Audit logs** (this AgDR): low-to-medium volume, immutable, queryable-by-actor over years, tamper-evident — for SOC2/GDPR/legal evidence
 - Loki rejected for audit logs because: (a) time-based retention fights ≥1y/7y compliance requirements, (b) high-cardinality `actor_id` as label collapses query performance, (c) no native immutability/tamper-evidence, (d) deletion model unsuitable for crypto-shred PII pattern
- **Compliance baseline 2026**:
 - **SOC2 Type II** (AICPA Trust Services Criteria CC6.1 logical access logging, CC6.2/6.3 provisioning/auth, CC7.2 system event monitoring, CC7.3 incident detection): minimum 1y audit log retention, often 7y; queryable-by-actor; tamper-evident expected by 2026 auditors per AWS QLDB / GCP Verifiable Ledger pattern parity
 - **GDPR Article 17 erasure right**: paragraph 3(b) and 3(e) explicitly exempt audit logs retained for legal-obligation and legal-claims-defense purposes, but PII payload in audit rows must still be addressed — EDPB Guidelines 02/2023 endorse crypto-shredding (per-tenant DEK destruction) as valid erasure mechanism while preserving audit-row integrity
 - **B2B buyer expectations**: enterprise procurement increasingly requires SOC2 Type II + GDPR DPA + audit log export capability before signing; designing for compliance from day one avoids late-stage rewrites
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **Postgres dedicated `audit` schema** = within-PG-ecosystem boring (no new DB engine, no SaaS audit log dependency)
 - **Postgres triggers** = within-PG-ecosystem boring (decades of production use, gap-free capture)
 - **`pg_partman`** = within-PG-ecosystem boring (battle-tested partition manager)
 - **Hash chain in PL/pgSQL** = within-PG-ecosystem boring (~50 LoC SECURITY DEFINER function, no new tooling)
 - **OVH Secret Manager for per-tenant DEKs** = reuses [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (zero new secrets infrastructure)
 - **SeaweedFS for archival** = reuses [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (zero new object storage)
 - **Grafana for read access** = reuses [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) Postgres datasource pattern
- **Glyph 2024 boundary-token reasoning correctly applied**: every component stays within an ecosystem already committed to. No new database (rejected: separate Postgres instance, SeaweedFS-only WORM), no new SaaS (rejected: Vanta, Drata, AuditLogHQ, AWS QLDB managed service), no new tamper-evidence stack (rejected: separate blockchain ledger, immudb, OpenZeppelin Defender).
- **Adversarial review identified critical traps** (preserved in Decision):
 - App-layer interceptor capture has gap classes that cannot be enumerated (Prisma Studio, psql, migrations, async workers without wrap, raw SQL)
 - Month-only RANGE partitioning creates outage class (forgotten future partitions = INSERT fails = app-wide outage) and forces cross-partition scans for tenant queries
 - Per-tenant DEK crypto-shred is non-negotiable in EU 2026 — bolt-on later = painful PII migration
 - CI must assert post-migration that triggers + REVOKEs survive (otherwise migration accidentally bypasses controls)
- **OLS reference**: OLS does **not** currently have a structured audit log pattern (some auth events logged to Pino but not in dedicated immutable table). Paved road introduces this as canonical pattern — no OLS continuity to inherit, but OLS should adopt this pattern when SOC2/B2B enterprise customer signs.

## Options Considered

### Storage location

| Option | Pros | Cons |
|--------|------|------|
| **Dedicated `audit` schema in main Postgres instance** | Within-PG-ecosystem boring (zero new infra); reuses WAL-G/pg_back backup pipeline ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md), [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md)); reuses Grafana Postgres datasource ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)); schema isolation + 5-role separation provides logical separation without operational doubling | Same-instance compromise risk (mitigated by SECURITY DEFINER + role separation + externalized Merkle root); shares WAL with business data |
| Separate Postgres instance | True process-level isolation | Doubles backup ops + WAL-G + monitoring; B2B SaaS overhead unjustified pre-team-growth; same-host compromise still possible |
| SeaweedFS append-only WORM bucket | Object-storage-native immutability | Loses SQL query model (auditor queries by tenant/actor become Parquet scans); requires custom write API; no transactional guarantees with business data |
| SaaS audit log service (Vanta, Drata, AuditLogHQ) | Outsourced compliance | Vanta/Drata are GRC platforms NOT application audit log stores; AuditLogHQ = 4th McKinley token; vendor lock-in; PII data leaves self-hosted boundary |
| AWS QLDB / GCP Verifiable Ledger | Native tamper-evidence | Cloud-managed lock-in; clashes with self-hosted posture; Glyph boundary violation |

### Capture mechanism

| Option | Pros | Cons |
|--------|------|------|
| **Postgres triggers (primary) + NestJS middleware for context (`SET LOCAL app.actor_*`)** | Gap-free capture (catches Prisma Studio, psql, migrations, async workers, raw SQL); single source of truth (triggers write rows); actor context via `current_setting` reads middleware-injected variables | Trigger logic in PL/pgSQL (less testable than TS); requires every entry path to set local context (Prisma extension wraps `$transaction` to enforce) |
| App-layer NestJS interceptor (`@Auditable` decorator) | Has actor + request_id + IP natively; pure TypeScript | **Inumerable gap classes**: Prisma Studio, manual psql, Prisma migrations, BullMQ jobs without wrap, raw `$executeRaw` — all bypass; cannot be enumerated for compliance proof |
| Both (triggers + interceptor writing same rows) | Defense in depth | Duplicate rows; double storage; complexity overhead with no compliance gain over triggers-only |
| `pgaudit` extension | Battle-tested DBA tool | Logs to Postgres log files (text), would need re-parsing back into table; designed for DBA log review, not in-app audit; verbose every-statement output overwhelms Loki |
| Change Data Capture (Debezium) | Cross-DB pattern | 4th McKinley token (new pipeline + Kafka/equivalent); overkill for in-DB audit |

### Partitioning strategy

| Option | Pros | Cons |
|--------|------|------|
| **HASH by `tenant_id` (top-level) + RANGE by month (sub-partition) via `pg_partman`** | Tenant-scoped queries prune to a single tenant's hash partition (matches actual auditor query pattern); month sub-partitions enable archival; pg_partman handles future-partition pre-creation via cron | More complex DDL; requires monitoring partition-creation gap |
| Month-only RANGE partitioning | Simple | **Outage class** (forgotten future partition = INSERT fails = app-wide failure if writes are sync); cross-partition scans for tenant queries; B2B query pattern misalignment |
| No partitioning (single table) | Simplest | Storage growth unbounded; query performance degrades at >10M rows; archival requires per-row deletion not partition drop |
| pg_partman with monthly RANGE only | Auto-creates partitions | Same query/outage issues as month-only; missing tenant-first benefit |

### Append-only enforcement

| Option | Pros | Cons |
|--------|------|------|
| **5-role separation + SECURITY DEFINER insert function + REVOKE UPDATE/DELETE/TRUNCATE + BEFORE UPDATE/DELETE/TRUNCATE trigger raising exception** | Defense in depth (4 independent layers); migration role isolated from audit schema; superuser bypass detected via Merkle root; CI check asserts controls survive migrations | More setup complexity; 5 roles to provision and document |
| App role with INSERT only + REVOKE UPDATE/DELETE | Simple | Migration role can DROP table; superuser silent bypass undetectable; no defense if app role is compromised |
| RLS policies | Native PG | RLS is for SELECT/INSERT filtering, NOT UPDATE prevention — wrong tool |
| Hash chain only (no role separation) | Tamper-detection | Doesn't prevent tampering, only detects post-hoc; superuser can re-compute chain after rewriting |

### Tamper-evidence

| Option | Pros | Cons |
|--------|------|------|
| **SHA256 hash chain (`prev_row_hash || row_canonical_json`) computed in SECURITY DEFINER function + daily Merkle root signed and externalized to SeaweedFS WORM bucket + email digest** | Detects tampering even by superuser (root externalized); ~50 LoC PL/pgSQL; SOC2 Type II 2026 auditor-friendly per AWS QLDB pattern parity; verification is O(n) batch job nightly | Verification cost grows linearly (mitigated by Merkle tree per partition); requires daily root publication infrastructure (cron + email + WORM upload) |
| Skip tamper-evidence at v1 | Less work | Below 2026 SOC2 Type II expectations; bolt-on later requires re-hashing all historical rows |
| Append-only enforcement only (no hash chain) | Simple | Cannot detect superuser-level tampering; auditors increasingly require cryptographic integrity proofs |
| Blockchain ledger (immudb, OpenZeppelin) | Native tamper-evidence | 4th McKinley token (new infrastructure); over-engineered for B2B SaaS pre-team |

### GDPR / erasure pattern

| Option | Pros | Cons |
|--------|------|------|
| **Crypto-shred per-tenant DEK (PII fields encrypted with per-tenant key stored in OVH Secret Manager; erasure destroys DEK → PII illegible while event row remains)** | EDPB Guidelines 02/2023-endorsed; reconciles GDPR Art 17 with SOC2 retention; preserves audit row integrity (no row deletion = no chain break); reuses [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) OVH Secret Manager | DEK rotation policy must be documented; KMS lookups on every audit write (mitigated by short-lived DEK cache in app); requires PII field allowlist in trigger |
| Tombstone PII fields in-place (set `actor_email = NULL`) | Simple | UPDATE breaks append-only enforcement; chain hash invalidation; auditor-confusing pattern |
| Delete erasure-requested rows | Naive compliance | Breaks chain; loses event evidence required for legal-claims defense exemption |
| Pseudonymize at write (hash actor_email) | Privacy-preserving | Loses incident-response utility; cannot re-identify for legitimate breach investigation |

### Schema

| Option | Pros | Cons |
|--------|------|------|
| **Dotted-namespace `action` (Stripe-style: `auth.login.success`, `billing.invoice.refunded`)** | Survives schema evolution; aligns with Stripe Events + GitHub audit log conventions | Strings (no enum) — typo risk mitigated by TypeScript const + lint rule |
| Generic CRUD enum (`CREATE`, `UPDATE`, `DELETE`, `READ`) | Simple | Loses business semantic; future events (impersonation, MFA challenge) don't fit CRUD |
| `before` + `after` JSONB (always both) | Full reconstruction | Doubles storage on small UPDATEs |
| **`changes` JSONB with `{before, after}` for UPDATE/DELETE only; CREATE has only `after`; READ has neither** | GitHub/Stripe pattern; storage-efficient | Requires trigger logic per operation type |

### Retention + archival

| Option | Pros | Cons |
|--------|------|------|
| **13 months hot in Postgres + 7 years total + three-phase archival to SeaweedFS as Parquet** | Covers SOC2 Type II audit window (6-12 months evidence); aligns with B2B buyer expectations; Parquet enables DuckDB queries on archived data; ~10× compression vs JSONL.gz | Three-phase archival requires verification logic |
| 7 years hot in Postgres | Simple | Unbounded growth; query performance degrades; backup cost balloons |
| Daily pg_dump → SeaweedFS (no partitioning) | Simple | No selective archival; full DB dump every day; restoration granularity is full DB |
| 1 year hot, drop after | Storage-efficient | Below B2B buyer + SOC2 Type II expectations |

### Read access

| Option | Pros | Cons |
|--------|------|------|
| **Grafana Postgres datasource via `audit_reader` role + CLI export script** | Reuses [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md); no new UI to build; founder + future support team accesses via existing Grafana login; CLI for compliance/SAR exports in JSONL or Parquet | No tenant-facing UI v1 (deferred trip wire) |
| Custom admin UI in the SPA | Beautiful for stakeholders | Mini-product to build (~3-5 days); v1 has no internal users requiring UI |
| Direct psql / Prisma Studio | Boring | No safe role separation; risk of accidental write |
| Tenant-facing audit log UI | Enterprise-customer feature | Defer until first paying enterprise asks |

## Decision

Chosen: **Postgres dedicated `audit` schema in main DB instance + trigger-driven capture (NestJS middleware sets `SET LOCAL app.actor_*` context) + HASH partition by `tenant_id` with monthly RANGE sub-partitions via `pg_partman` + 5-role separation + REVOKE UPDATE/DELETE/TRUNCATE + BEFORE trigger guard + SHA256 hash chain in SECURITY DEFINER function + daily Merkle root signed and externalized to SeaweedFS WORM bucket + crypto-shred per-tenant DEK in OVH Secret Manager + three-phase Parquet archival to SeaweedFS + Grafana Postgres datasource read + CLI export script + CI post-migration assertion**, because:

1. **Choose Boring Technology framework rigorously applied** — every component is the within-PG/within-self-hosted-stack boring incumbent. Postgres triggers (decades of production use), `pg_partman` (battle-tested partition manager), PL/pgSQL hash chain (~50 LoC, no new tooling), OVH Secret Manager for DEK storage (already committed via [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)), SeaweedFS for archival (already committed via [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)), Grafana Postgres datasource (already committed via [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).
2. **Glyph 2024 boundary-token reasoning correctly applied** — zero new ecosystem boundary crossed. No new database engine, no SaaS audit dependency, no new tamper-evidence stack. All within Postgres + NestJS + Prisma + SeaweedFS + Grafana + OVH Secret Manager + WAL-G ecosystems already committed to.
3. **Adversarial-validated 3 load-bearing architectural choices** override the obvious "app-layer interceptor + month-only partitioning + skip tamper-evidence" recommendation:
 - **Triggers as primary capture** because app-layer audit has inumerable gap classes (Prisma Studio direct connections, manual psql, Prisma migrations, BullMQ workers without wrap, raw `$executeRaw`); compliance proofs require enumerable coverage
 - **HASH partition by `tenant_id` first, RANGE sub-partition by month** because B2B multi-tenant queries are tenant-scoped (auditor questions like "all events for tenant X in 2025"); month-only partitioning forces cross-partition scans + creates outage class on forgotten future partitions
 - **Crypto-shred per-tenant DEK at v1** (NOT deferred) because EDPB 2025 Guidelines 02/2023 establish this as the standard GDPR Art 17 reconciliation with SOC2 retention; bolt-on later = painful PII migration touching every historical row
4. **Tamper-evidence shipped at v1** — SHA256 hash chain + daily Merkle root externalized to SeaweedFS WORM bucket + email digest is table stakes for SOC2 Type II in 2026 per AWS QLDB / GCP Verifiable Ledger pattern parity. Cost: ~50 LoC PL/pgSQL + cron job + Merkle verification batch nightly. Defers the harder problem (selling SOC2 Type II late) by a one-time engineering investment.
5. **Defense-in-depth append-only** via 4 independent layers: (a) `app_rw` role calls SECURITY DEFINER function only (no direct INSERT), (b) `audit_writer` role owns the function, (c) REVOKE UPDATE/DELETE/TRUNCATE on `audit.events` from all but `audit_admin`, (d) BEFORE UPDATE/DELETE/TRUNCATE trigger raising exception. Compromising any one layer doesn't grant audit modification.
6. **CI post-migration assertion** prevents accidental bypass — every deploy runs a check that asserts triggers + REVOKEs + hash-chain function still exist; fail deploy if any control missing.
7. **Architectural separation from operational logs** ([AgDR-0128](AgDR-0128-pino-as-logging-stack.md)) preserves the right tool for the right job: Pino+Loki for high-volume ephemeral debugging, Postgres audit for low-volume immutable compliance evidence. Cohérence on IPs: operational logs hash IPs (ephemeral debug, GDPR-friendly retention 14-30d); audit logs store `ip_inet` raw inside crypto-shred-protected fields (incident response utility, GDPR exempted under Art 17(3)(b/e), pseudonymized via DEK destruction on erasure).
8. **Paved road = production-grade template, NOT MVP** — the user explicitly reset the design from "simpler v1" to "pro v1" because partial implementation creates migration debt that exceeds upfront cost. Solo-dev pre-revenue is not justification for shipping a pattern that will need to be torn down at first enterprise prospect.
9. **Eliminations**: **Separate Postgres instance** (operational doubling unjustified pre-team); **SeaweedFS WORM-only** (loses SQL query model); **SaaS audit log services** (Vanta/Drata are GRC not audit stores; AuditLogHQ/QLDB = 4th token + lock-in); **App-layer interceptor as primary** (inumerable gap classes); **Month-only RANGE partitioning** (outage class + cross-partition scans); **Skip tamper-evidence v1** (below 2026 SOC2 Type II baseline); **Tombstone PII** (breaks append-only); **Delete erasure rows** (breaks chain + loses legal-claims evidence); **Custom admin UI v1** (mini-product to build, not v1 priority); **`pgaudit`** (DBA log file tool, not in-app audit store).
10. **Trade-offs accepted**: superuser bypass is unavoidable in single-trust-root B2B SaaS (mitigated only by externalized Merkle root that detects post-hoc tampering even when superuser is compromised); ~5 days of engineering effort at v1 (justified because paved road = template, not MVP); Grafana Postgres datasource for read access has limited UX vs custom admin UI (deferred trip wire to first paying enterprise customer).

## Consequences

### Schema (`audit` schema, `audit.events` table)

```sql
CREATE SCHEMA audit;

CREATE TABLE audit.events (
 id BIGINT GENERATED ALWAYS AS IDENTITY,
 occurred_at TIMESTAMPTZ NOT NULL DEFAULT now,
 tenant_id UUID NOT NULL, -- B2B multi-tenant scoping (partition key)
 actor_type TEXT NOT NULL, -- 'user' | 'api_key' | 'service' | 'system' | 'anonymous' | 'impersonated'
 actor_id TEXT, -- nullable (anonymous failed login)
 on_behalf_of_id TEXT, -- impersonation
 action TEXT NOT NULL, -- dotted: 'auth.login.success', 'billing.invoice.refunded'
 resource_type TEXT,
 resource_id TEXT,
 outcome TEXT NOT NULL, -- 'success' | 'failure' | 'denied'
 error_code TEXT,
 ip_inet INET, -- raw, encrypted with tenant DEK at rest
 user_agent TEXT,
 request_id UUID, -- correlate with Tempo trace
 trace_id TEXT, -- OTel trace_id (nullable for background jobs)
 cascade_root_id BIGINT, -- group cascading deletes
 changes JSONB, -- {before, after} for UPDATE; {after} for CREATE; null for READ
 metadata JSONB, -- free-form context
 pii_dek_version INTEGER NOT NULL, -- which tenant DEK version encrypted PII fields
 prev_row_hash BYTEA, -- previous row's row_hash (chain link)
 row_hash BYTEA NOT NULL, -- SHA256(prev_row_hash || canonical_json(this row))
 PRIMARY KEY (id, tenant_id, occurred_at) -- includes partition keys
) PARTITION BY HASH (tenant_id);
```

### Partitioning (`pg_partman`)

- **Top-level**: HASH partition by `tenant_id` (16 hash buckets default; resize via `pg_partman` with online split)
- **Sub-partitioning**: each hash bucket RANGE-partitioned by `occurred_at` monthly via `pg_partman`
- **Cron job**: `pg_partman.run_maintenance_proc` daily — pre-creates 6 months of future partitions
- **Monitoring**: Alloy scrapes Postgres for partition count + age of newest future partition; alert P1 if newest future < 30 days away (gap = imminent INSERT failure risk)

### Roles (5-role separation)

```sql
-- 1. Application read/write role (cannot INSERT directly into audit; calls SECURITY DEFINER function)
CREATE ROLE app_rw NOLOGIN;
GRANT USAGE ON SCHEMA audit TO app_rw;
GRANT EXECUTE ON FUNCTION audit.insert_event(...) TO app_rw;
-- NO direct INSERT/UPDATE/DELETE/SELECT on audit.events

-- 2. Audit writer role (owns the SECURITY DEFINER function)
CREATE ROLE audit_writer NOLOGIN;
GRANT INSERT, SELECT ON audit.events TO audit_writer;

-- 3. Audit reader role (Grafana datasource + CLI export)
CREATE ROLE audit_reader NOLOGIN;
GRANT USAGE ON SCHEMA audit TO audit_reader;
GRANT SELECT ON audit.events TO audit_reader;

-- 4. Migrator role (Prisma migrate deploy) — NO rights on audit schema
CREATE ROLE migrator NOLOGIN;
-- explicitly: REVOKE ALL ON SCHEMA audit FROM migrator;
-- audit DDL handled separately by audit_admin

-- 5. Audit admin role (one-shot DDL out-of-band, e.g., pg_partman setup, schema evolution)
CREATE ROLE audit_admin NOLOGIN SUPERUSER;
-- credentials in OVH Secret Manager, used only for explicit operations, never bound to app

-- Append-only enforcement on audit.events
REVOKE UPDATE, DELETE, TRUNCATE ON audit.events FROM PUBLIC, app_rw, audit_writer, audit_reader, migrator;
GRANT UPDATE, DELETE, TRUNCATE ON audit.events TO audit_admin; -- but BEFORE trigger still raises

CREATE OR REPLACE FUNCTION audit.deny_modification RETURNS TRIGGER AS $$
BEGIN
 RAISE EXCEPTION 'audit.events is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_no_update_delete
 BEFORE UPDATE OR DELETE OR TRUNCATE ON audit.events
 FOR EACH STATEMENT EXECUTE FUNCTION audit.deny_modification;
```

### Capture mechanism (triggers + middleware)

- **NestJS middleware** at start of every request transaction sets local context:
 ```sql
 SET LOCAL app.actor_id = '<jwt user id>';
 SET LOCAL app.actor_type = 'user';
 SET LOCAL app.tenant_id = '<tenant uuid>';
 SET LOCAL app.request_id = '<uuid>';
 SET LOCAL app.trace_id = '<otel trace_id>';
 SET LOCAL app.ip_inet = '<inet>';
 SET LOCAL app.user_agent = '<string>';
 ```
- **Prisma Client Extension** wraps `$transaction` calls (BullMQ workers, scheduled tasks, raw queries) to enforce the same `SET LOCAL` context — fails the transaction if context missing
- **Triggers on every audited business table** (allowlist defined per project, baseline below) call `audit.insert_event` SECURITY DEFINER function which:
 1. Reads current_setting('app.actor_id', true) etc.
 2. Looks up tenant DEK from OVH Secret Manager (cached short-lived)
 3. Encrypts PII fields (`ip_inet`, `actor_email` in metadata) with tenant DEK
 4. Computes `row_hash = SHA256(prev_row_hash || canonical_json(row))`
 5. INSERTs into `audit.events` (as `audit_writer`)
- **Mandatory event allowlist (baseline for every paved-road project)**:
 - **Authentication**: `auth.login.{success,failure}`, `auth.logout`, `auth.mfa.{enrolled,removed,challenge_failed}`, `auth.password.{changed,reset_requested}`, `auth.session.revoked`, `auth.oauth.{linked,unlinked}`
 - **Authorization & identity**: `user.{created,deleted,suspended,invited}`, `user.role.{granted,revoked}`, `apikey.{created,revoked,used_first_time}`
 - **Tenant/org**: `org.{created}`, `org.member.{added,removed}`, `org.settings.changed`, `org.sso.configured`
 - **Sensitive data**: `pii.exported`, `data.bulk_download`, `customer.impersonation.{started,ended}`
 - **Billing**: `billing.payment_method.{added,removed}`, `billing.subscription.changed`, `billing.invoice.refunded`
 - **Admin/config**: `feature_flag.changed`, `webhook.endpoint.created`, `secret.rotated`, `data.export.requested`, `gdpr.erasure.executed`
 - **Security**: `auth.rate_limit.tripped`, `auth.brute_force.detected`, `csrf.violation`, `permission.denied` (recurrent — sampled to avoid flooding)

### Tamper-evidence (hash chain + Merkle root)

- **Per-row hash chain** computed in `audit.insert_event`:
 - `row_hash = SHA256(prev_row_hash || canonical_json(row))`
 - First row of a hash partition seeds with `prev_row_hash = SHA256('genesis-' || tenant_id || partition_id)`
- **Daily Merkle root job** (cron 03:00 UTC):
 1. For each closed partition (yesterday and older), compute Merkle tree of `row_hash` values
 2. Root = single SHA256 per partition per day
 3. Sign root with founder GPG key (private in OVH Secret Manager)
 4. Push signed root to SeaweedFS **WORM bucket** (`audit-merkle-roots/YYYY-MM-DD.json.sig`)
 5. Email digest of all roots to founder address
- **Verification job** (cron weekly, manual on incident):
 - Re-compute Merkle tree from current DB state
 - Compare against signed root in WORM bucket
 - Mismatch → P1 alert "audit log integrity compromised"
- **DR runbook**: post-WAL-G restore verification = re-compute Merkle vs externalized roots before declaring DB healthy

### GDPR crypto-shred (per-tenant DEK)

- **DEK lifecycle**:
 - On tenant creation: generate 256-bit AES-GCM DEK, store in OVH Secret Manager at `secret/audit/tenant-dek/<tenant_id>` ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md))
 - On audit insert: app passes tenant_id; SECURITY DEFINER function fetches DEK (short-lived cache in app), encrypts PII fields (`ip_inet`, any `actor_email` in metadata)
 - `pii_dek_version` column tracks which DEK version encrypted the row (enables key rotation)
- **GDPR Art 17 erasure**:
 - User requests erasure → app destroys tenant DEK in OVH Secret Manager (or specific user DEK if per-user keys later)
 - All historical audit rows for that tenant become cryptographically illegible (PII fields = ciphertext that can never be decrypted)
 - Event row remains intact (action, timestamp, outcome, hash chain) for legal-claims-defense exemption Art 17(3)(b/e)
- **PII field allowlist** in trigger: only `ip_inet` + nested PII paths in `metadata` JSONB (e.g., `metadata.actor_email`, `metadata.user_full_name`); business-irrelevant fields (`action`, `resource_type`, etc.) are NOT encrypted
- **Documentation**: privacy policy + DPA explicitly mention crypto-shredding as the erasure mechanism for audit logs (per EDPB Guidelines 02/2023)

### Retention + archival (three-phase Parquet)

- **Hot retention**: 13 months in Postgres (covers current month + trailing 12 months for SOC2 Type II audit window)
- **Total retention**: 7 years (aligned with B2B buyer expectations + SOX-equivalent norms)
- **Three-phase archival** (cron monthly):
 1. **Export**: dump partition (`tenant_X` × `2024-04`) to SeaweedFS as Parquet (`s3://audit-archive/tenant=<id>/year=2024/month=04/data.parquet`)
 2. **Verify**: SHA256 + row count of exported Parquet matches source partition; cross-check Merkle root for that partition matches WORM bucket
 3. **Drop**: only after verification → `DETACH PARTITION` then `DROP`
- **DuckDB queryability**: archived Parquet files queryable via DuckDB on a workstation for compliance/legal exports without restoring to Postgres

### Read access

- **Grafana Postgres datasource** configured with `audit_reader` credentials (read-only)
- **Pre-built dashboards**: "auth events for user X", "permission denied trends", "tenant Y activity", "GDPR erasure history"
- **CLI export script** (`pnpm audit:export --tenant=<id> --from=<date> --to=<date> --format=jsonl|parquet`) for compliance exports + SAR (Subject Access Requests)
- **Tenant-facing audit UI**: deferred trip wire (first paying enterprise customer asks)

### CI / Migration safety

- **Post-migration assertion** in CI deploy pipeline:
 - Asserts trigger `audit_no_update_delete` exists on `audit.events`
 - Asserts REVOKEs on `app_rw`, `audit_writer`, `audit_reader`, `migrator` survived
 - Asserts `audit.insert_event` SECURITY DEFINER function still exists
 - **Fail deploy** if any control missing
- **`migrator` role explicitly cannot DROP `audit` schema** (verified at role creation + asserted in CI)

### Re-evaluation triggers

- Compliance scope change (e.g., HIPAA, ISO 27001) requires additional audit fields or different retention
- Tenant count grows beyond 16 hash buckets needing online resize via `pg_partman`
- AWS QLDB / GCP Verifiable Ledger pricing or feature parity makes managed service economical (unlikely given self-hosted posture)
- Postgres version EOL or fundamental change in trigger/partition semantics

### Migration path if superseded

- Trigger functions + insert function are PL/pgSQL — translatable to other DBs via standard procedural SQL
- Schema is portable (no Postgres-specific types except INET/UUID/JSONB → most modern DBs have equivalents)
- Hash chain + Merkle pattern is DB-agnostic
- Real cost of migration is re-encrypting historical PII with new KMS scheme + re-validating Merkle roots — months of work, not days

## Baseline & Deviations

**Baseline:** [PostgreSQL Table Partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html) + [pg_partman](https://github.com/pgpartman/pg_partman) + [EDPB Guidelines 02/2023 (crypto-shredding for erasure)](https://www.edpb.europa.eu/) + [AICPA SOC 2 Trust Services Criteria](https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260511132527/https://www.postgresql.org/docs/current/ddl-partitioning.html
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Partitioning strategy | Postgres docs + pg_partman commonly illustrate single-axis RANGE by month for time-series | Two-axis HASH by `tenant_id` (16 buckets) + RANGE sub-partition by month via pg_partman | B2B multi-tenant audit queries are tenant-first; month-only partitioning forces cross-partition scans + creates outage class on forgotten future partitions |
| Tamper-evidence | Postgres + pg_partman do not prescribe tamper-evidence; pgaudit logs to text files | SHA256 hash chain in SECURITY DEFINER insert function + daily Merkle root signed and externalized to SeaweedFS WORM bucket + email digest | SOC2 Type II 2026 expects cryptographic integrity proofs (AWS QLDB / GCP Verifiable Ledger pattern parity); externalized root detects superuser tampering |
| Append-only enforcement | Postgres documents REVOKE as the canonical mechanism | 4-layer defense in depth: 5-role separation + SECURITY DEFINER insert function + REVOKE UPDATE/DELETE/TRUNCATE + BEFORE trigger raising exception | Compromising any one layer must not grant audit modification; CI assertion verifies all controls survive migrations |
| GDPR Article 17 erasure | EDPB Guidelines 02/2023 endorse crypto-shredding but leave key topology to implementer | Per-tenant DEK in OVH Secret Manager, destroyed on erasure; PII fields encrypted at write; audit row preserved intact for Art 17(3)(b/e) legal-claims defense exemption | Reconciles GDPR erasure with SOC2 retention without breaking hash chain; per-tenant scope balances key-management surface vs blast radius |
| Capture mechanism | pgaudit (vendor canonical for Postgres audit) logs every statement to text log files | Postgres triggers as primary capture writing to dedicated `audit.events` table + NestJS middleware sets `SET LOCAL app.actor_*` for trigger read | pgaudit is DBA log-review tool not in-app audit store; triggers catch every state change including Prisma Studio / psql / migrations / BullMQ raw queries |

## Artifacts

- This AgDR
- PostgreSQL Documentation — Table Partitioning: <https://www.postgresql.org/docs/current/ddl-partitioning.html>
- pg_partman GitHub: <https://github.com/pgpartman/pg_partman>
- PostgreSQL Documentation — REVOKE: <https://www.postgresql.org/docs/current/sql-revoke.html>
- PostgreSQL wiki — Audit trigger 91plus: <https://wiki.postgresql.org/wiki/Audit_trigger_91plus>
- pgAudit official site: <https://www.pgaudit.org/>
- Bytebase — Postgres Audit Logging Guide: <https://www.bytebase.com/blog/postgres-audit-logging/>
- Tiger Data — What Is Audit Logging in PostgreSQL: <https://www.tigerdata.com/learn/what-is-audit-logging-and-how-to-enable-it-in-postgresql>
- LogVault — The audit_logs table architectural anti-pattern: <https://www.logvault.app/blog/audit-logs-table-anti-pattern>
- Stripe API — Events object reference: <https://docs.stripe.com/api/events>
- GitHub Docs — Streaming the audit log for your enterprise: <https://docs.github.com/en/enterprise-cloud@latest/admin/monitoring-activity-in-your-enterprise/reviewing-audit-logs-for-your-enterprise/streaming-the-audit-log-for-your-enterprise>
- GitHub Docs — Audit log events for enterprise: <https://docs.github.com/en/enterprise-cloud@latest/admin/concepts/security-and-compliance/audit-log-for-an-enterprise>
- AWS Prescriptive Guidance — Tamper-evident logs with hash chains in PostgreSQL: <https://docs.aws.amazon.com/prescriptive-guidance/>
- AWS QLDB product page (immutable ledger DB pattern reference): <https://aws.amazon.com/qldb/>
- AICPA — SOC 2 Trust Services Criteria: <https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services>
- SOC2Auditors — SOC 2 CC6 & CC7 Deep-Dive 2026: <https://soc2auditors.org/insights/soc-2-security-controls/>
- EDPB Guidelines 02/2023 (crypto-shredding as valid erasure): <https://www.edpb.europa.eu/>
- Clarip — GDPR Article 17 Right to Erasure (paragraph 3 exceptions): <https://www.clarip.com/data-privacy/gdpr-erasure/>
- Exabeam — GDPR Article 17 audit log exemption: <https://www.exabeam.com/explainers/gdpr-compliance/what-is-gdpr-article-17-right-to-erasure-and-4-ways-to-achieve-compliance/>
- Cropsly — Implementing Audit Logging in NestJS (interceptor pattern): <https://cropsly.com/blog/implementing-audit-logging-in-a-nestjs-application>
- Martin Kleppmann — Designing Data-Intensive Applications Ch.11 (immutable data + append-only logs): <https://dataintensive.net/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens (boundary tokens): <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related decisions: [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (Postgres 17), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS — middleware SET LOCAL), [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) (Prisma — Client Extension wraps $transaction), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (OVH Secret Manager — per-tenant DEK + GPG key storage), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Postgres datasource for read), [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (WAL-G — DR with hash chain re-verification), [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) (pg_back — logical backup), [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (SeaweedFS — Parquet archive + WORM bucket for Merkle roots), [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md) (Infomaniak SMTP — daily Merkle digest email), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice + boundary-token framework), [AgDR-0128](AgDR-0128-pino-as-logging-stack.md) (operational logs in Loki — explicit complement, not replacement)
- OLS reference: OLS — OLS does NOT currently have structured audit log pattern; some auth events logged to Pino but not in dedicated immutable table. Paved road introduces this as canonical pattern; OLS to adopt when SOC2/B2B enterprise customer signs.
