---
id: AgDR-0087
timestamp: 2026-05-06T03:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: forced-move
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/wal-g/wal-g.json
    sha256: 744e51b72a9e2895f6aadeaf4931a4b2a8baeecf3848c67d301c8a9f9d7cea7b
---

# WAL-G as the physical backup and PITR engine

> In the context of a self-hosted PostgreSQL paved-road needing PITR backup, where WAL-G is OSS PG physical-backup tool with native S3-compatible storage, I decided WAL-G as the physical backup and PITR engine, to achieve sub-minute RPO + streaming archival, accepting WAL-G's CLI surface vs Barman.

## Context

- **PostgreSQL 17 self-hosted on Docker Compose** ([AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)) — no managed RDS / Cloud SQL / Cosmos / Crunchy Bridge fallback, the backup tooling must live in our infra and our restore runbook must work without vendor escalation.
- **The paved-road S3-compatible object storage layer** ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) is already deployed — backup tooling must be S3-native to land directly in the object store without a translation layer.
- **DR targets**: **RPO ≤ 60s** (Recovery Point Objective — maximum data loss in seconds) requires **continuous WAL archiving**, not periodic dumps. **RTO ≤ 30 min** (Recovery Time Objective) requires **fast parallel restore** of base backup + replay of recent WAL.
- **RGPD Article 32** mandates *"the ability to restore the availability and access to personal data in a timely manner in the event of a physical or technical incident"* — physical PITR is the audit-defensible path.
- **2026 industry event reshaping the choice**: pgBackRest was **archived on 2026-04-27**. Crunchy Data was acquired by Snowflake in 2025; sole maintainer David Steele lost corporate sponsorship; v2.58.0 is the final release. Confirmed by [thebuild.com — Notice of Obsolescence](https://thebuild.com/blog/2026/04/27/notice-of-obsolescence/), [Percona Community](https://percona.community/blog/2026/04/28/pgbackrest-is-archived-what-now/), [LWN](https://lwn.net/Articles/1069951/), [HN thread 47919997](https://news.ycombinator.com/item?id=47919997). pgBackRest is **disqualified for new deployments**.
- **Post-archival expert guidance** ([Pettus, 2026-04-30](https://thebuild.com/blog/2026/04/30/after-pgbackrest/)): *"WAL-G if cloud-resident, Barman if on-prem. Both are real, both are maintained, both will still be around in three years."* Our S3-compatible object storage layer = cloud-resident → WAL-G.
- **Production-at-scale validators**:
 - **Zalando Spilo + postgres-operator** ([github.com/zalando/spilo](https://github.com/zalando/spilo)) — WAL-G default, hundreds of Postgres clusters in production for 5+ years, e-commerce 50M+ users
 - **Microsoft Azure Cosmos DB for PostgreSQL** (ex-Citus) — WAL-G origin context
 - **CloudNativePG** (CNCF) — first-class `plugin-wal-g` ([github.com/cloudnative-pg/plugin-wal-g](https://github.com/cloudnative-pg/plugin-wal-g)) <!-- # agdr-skip-url-check -->
 - **Yandex Managed Postgres** — WAL-G is a Yandex-led project, used in their managed offering
- **WAL-G v3.0.8 (January 2026)** — actively maintained ([postgresql.org/about/news/wal-g-308-released-3219](https://www.postgresql.org/about/news/wal-g-308-released-3219/)). Direct-IO reader (lower memory footprint), first-party Prometheus metrics improvements, S3 multipart uploads improvements. The 2024→Jan 2026 release gap raised abandonment fears that v3.0.8 has resolved — but it remains a watched signal.
- **Logical companion is mandatory but out of scope here**: physical backups (this AgDR) cover hardware/disk failure + cluster-wide PITR; they do **not** efficiently support table-level restore or cross-version migration. A separate logical-dump tool covers that — see companion [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) (pg_back). The two layers are non-redundant — every Postgres expert in 2026 (Pettus, Yildirim/Xata, Fittl/pganalyze) endorses the dual-layer pattern.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **WAL-G** | Pettus's explicit 2026 pick for cloud-resident; Zalando/Microsoft/CNCF/Yandex production weight; single Go static binary (no daemon, no Python); first-class S3-compatible object storage support with path-style addressing; native client-side encryption (libsodium / OpenPGP); continuous WAL archiving + delta backups; parallel restore; Apache-2.0 OSI; v3.0.8 (Jan 2026) actively maintained | Documentation thin ("you will read the source" — Pettus); 2024 release gap raised abandonment fears; libsodium key management has had sharp edges historically (Issue #1086 lineage); Yandex governance concerns |
| Barman | Pettus's pick for **on-prem** deployments; EDB-backed maintenance (3.18 in 2026); CloudNativePG default via `barman-cloud`; mature | Architectural shape **wrong for single-VPS Compose** (designed as a centralized backup-host model); **no native client-side encryption** (Barman issues #1155 / #1071 — relies on bucket-side SSE which is a real RGPD/SOC2 audit risk on a self-managed object store we cannot independently audit through a third-party-controlled keystore); Python daemon footprint; for our context = mismatched |
| pgBackRest | Historical industry leader, mature, parallel restore best-in-class | **ARCHIVED 2026-04-27**, no future maintenance, disqualified for new deployments |
| pgmoneta | First-party Prometheus endpoint (best-in-class observability story); BSD-3-Clause; native incremental on PG17 + GSoC backport to PG13-16; AES encryption native; lightweight C daemon | **Pre-1.0 with active breaking changes** (vault migration in 0.21, S3 engine in active GSoC redesign); no major production adopter publicly named; too risky as primary tool today; **kept as supersede target post-1.0** |
| pg_basebackup + custom scripts (Postgres-native) | Zero new dependencies; Pg17 native incremental via `--incremental=PATH_TO_MANIFEST` + `pg_combinebackup` | Every operational concern (retention, expiry, integrity verification, restore tests, encryption, parallelism) is DIY — disproportionate operational burden vs WAL-G; Pettus only allows this *"if you can articulate why your scale is limited enough"* |
| ZFS snapshots + WAL archiving (filesystem-snapshot pattern) | Crash-consistent atomic snapshots (instantaneous, ~zero size); native checksum-based integrity verification; differential `zfs send / zfs receive` for offsite; Postgres docs explicitly endorse the pattern | **Not the 2026 cloud-resident standard** — no major adopter (Zalando/Microsoft/CNCF) uses ZFS for Postgres; deviates from paved road's mainstream tooling pattern; ZFS ops surface (root-on-ZFS or dedicated dataset, kernel module, tuning) is real upfront work; can be added later as an orthogonal layer if a specific need emerges |
| CloudNativePG | CNCF-graduated K8s operator; modern operator pattern with backup integrated | **Forces full K8s migration off Docker Compose** ([AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)) for a single-VPS context where the operator self-healing benefits do not apply (1 node = nothing to fail over to) — disproportionate scope for the backup-only need |
| Datadog DBM / Crunchy Bridge / EnterpriseDB Cloud | Managed, batteries-included | SaaS — clash with self-hosted posture |

## Decision

Chosen: **WAL-G**, because (1) **Christophe Pettus's explicit 2026 post-pgBackRest guidance** ([thebuild.com — After pgBackRest, 2026-04-30](https://thebuild.com/blog/2026/04/30/after-pgbackrest/)) names WAL-G as the right tool for cloud-resident object-storage Postgres deployments — that is exactly our profile (paved-road S3-compatible object storage local + future S3/B2/Wasabi offsite); (2) **production weight at scale** is unmatched: Zalando runs WAL-G via Spilo + postgres-operator on hundreds of clusters in production for 5+ years (open-sourced), Microsoft Azure Cosmos DB for PostgreSQL (Citus origin) uses it, CloudNativePG ships an official `plugin-wal-g`, Yandex Managed Postgres runs it — when the 4 largest cloud-native Postgres deployers all converge on the same tool, it is the standard; (3) **single Go static binary** is the lowest possible operational footprint — no Python runtime (Barman), no daemon (Barman / pgmoneta), no JVM, no K8s operator (CloudNativePG); (4) **first-class S3-compatible object storage support** with path-style addressing means our local object store ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) works today and a future swap to B2/Wasabi/S3 is one env var; (5) **native client-side encryption** (libsodium XChaCha20 or OpenPGP) — keys held by us, not the storage backend, defensible to RGPD/SOC2 auditors as defense-in-depth; (6) **continuous WAL archiving** meets RPO ≤ 60s with `archive_command = wal-g wal-push %p` and `archive_timeout = 60s`; **parallel restore** meets RTO ≤ 30 min on early-stage SaaS cluster sizes; (7) **Apache-2.0 / OSI** clean, no rug-pull risk like the FSL/SSPL/BSL trajectory of Sentry/Mongo/HashiCorp; (8) **Barman eliminated** by wrong architectural shape (centralized backup-host topology for our single-VPS Compose context) and by lack of native client-side encryption; (9) **pgBackRest eliminated** by archival 2026-04-27; (10) **pgmoneta eliminated** as primary by pre-1.0 status with active breaking changes — kept as documented supersede target post-1.0; (11) **ZFS pattern eliminated** as primary because it is not the 2026 cloud-resident industry standard and deviates from paved-road mainstream tooling — can be added later as an orthogonal layer if a specific need emerges; (12) **trade-offs accepted**: WAL-G docs are thin (mitigated by paved-road runbooks + restore drills), 2024 release gap was a warning shot (mitigated by re-evaluation trigger).

This AgDR fixes the **physical backup engine and PITR layer**. Detailed configuration (scrape intervals, retention windows, archive_timeout, base backup cadence, encryption key material, object storage bucket policy, Prometheus exporter wiring, restore drill cadence, runbook content) follows the **official WAL-G documentation** at implementation time.

## Consequences

- All paved-road projects deploy **WAL-G** (current stable major) as a sidecar/init container next to PostgreSQL, with the Postgres `archive_command` set to `wal-g wal-push %p`.
- **Default configuration** (paved-road baseline, tunable per project):
 - **Storage backend**: paved-road S3-compatible object storage ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) via `WALG_S3_PREFIX=s3://wal-archive` and `AWS_S3_FORCE_PATH_STYLE=true`, with separate buckets `wal-archive/` (continuous) and `base-backups/` (periodic)
 - **archive_timeout = 60s** in `postgresql.conf` to enforce RPO ≤ 60s
 - **Base backup cadence** = daily, retention = 7 base backups (1 week of full PITR coverage)
 - **Compression** = `WALG_COMPRESSION_METHOD=brotli` (best ratio) or `zstd` (faster CPU on small VPS — choose per project)
 - **Client-side encryption** = `WALG_LIBSODIUM_KEY_PATH=/run/secrets/walg-key` with the key sourced from OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) at runtime, never committed
 - **Parallelism** = `WALG_UPLOAD_CONCURRENCY=8`, `WALG_DOWNLOAD_CONCURRENCY=8` for restore speed
- **Encryption**: libsodium XChaCha20 by default (key from OVH Secret Manager). OpenPGP available for projects with existing PGP key infrastructure. Key rotation procedure documented in the runbook.
- **Companion logical layer**: every paved-road project also runs **pg_back** ([AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md)) for table-level recovery + cross-version safety. WAL-G alone is **not sufficient** — physical and logical backups address orthogonal failure modes (Pettus, Xata's Yildirim, Fittl/pganalyze converge on this).
- **Hardening**: WAL-G binary runs as the `postgres` user, not root. Object storage ingress restricted to internal Docker network (no public exposure of the WAL-G S3 endpoint). Encryption keys distributed via OVH Secret Manager at container start, never written to disk in cleartext.
- **Monitoring**: WAL-G v3.0.8+ ships first-party Prometheus metrics. Grafana dashboards include: `wal_age_seconds` (alert if > 5 min — WAL gap), `last_base_backup_age_hours` (alert if > 25h — daily backup missed), `walg_upload_failures_total` (alert on > 0). Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)) with PagerDuty/email routing.
- **Restore drill**: **mandatory quarterly restore-to-fresh-VPS drill**, runbook documented in the project's `docs/runbooks/dr-wal-restore.md`. Untested backups = broken backups (every post-mortem in the research starts with *"the backup job succeeded"*).
- **Documentation gap mitigation**: WAL-G docs are thin (Pettus). The paved road ships a **WAL-G operations runbook template** covering: install, configure, archive_command setup, restore procedure, common errors (`archive segment does not exist`, `key truncation`, etc.), key rotation, object storage bucket policy.
- **Detailed configuration** follows the **official WAL-G documentation** at implementation time and the OLS/OLS conventions as starting point (OLS already runs WAL-G v3.0.8 in production with this exact pattern — direct continuity, no new architectural surface for OLS adoption).
- **Re-evaluation triggers** for moving to Barman / pgmoneta / ZFS:
 - WAL-G goes **>18 months without a release** (the 2024 gap was a warning; another such gap = abandonment signal)
 - **pgmoneta hits 1.0** with stable S3 engine and a public production case study → reconsider for the cleaner monitoring story and BSD-3 license
 - **A paved-road project moves to K8s** → reconsider via CloudNativePG operator (which already integrates WAL-G via `plugin-wal-g`)
 - **A paved-road project moves to >1 node** with horizontal scaling → reconsider Barman's multi-server model
 - **A paved-road project hits a real disk performance bottleneck** that ZFS L2ARC/compression would solve → consider ZFS as orthogonal layer (does not require dropping WAL-G)
 - **An RGPD/SOC2 auditor explicitly rejects** community-maintained backup tooling → fall back to Barman (EDB-vendor-backed reduces audit friction)
- **Migration path** if superseded: WAL-G writes standard Postgres WAL files + base backups in tar format → restorable with any Postgres-compatible backup tool. No vendor lock-in.

## Baseline & Deviations

**Baseline:** [WAL-G documentation](https://wal-g.readthedocs.io/) + [WAL-G storage backends](https://wal-g.readthedocs.io/STORAGES/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260428121300/https://wal-g.readthedocs.io/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `archive_timeout` | Postgres + WAL-G docs leave `archive_timeout` operator-defined (default 0 = disabled) | 60s on the paved road | Enforces RPO ≤ 60s — vendor docs do not set a default, paved road binds the target |
| Compression | WAL-G docs default `WALG_COMPRESSION_METHOD=lz4` | `brotli` (best ratio) or `zstd` (faster on small VPS) per project | LZ4 sacrifices ratio for speed; small-VPS disk budget is the binding constraint, not CPU |
| Encryption | WAL-G docs make encryption optional (libsodium / OpenPGP both supported, neither default) | Mandatory client-side encryption via libsodium XChaCha20, key sourced from OVH Secret Manager at runtime | RGPD Article 32 + SOC2 expect encryption-at-rest with operator-held keys; vendor leaves it operator-defined |
| Backup retention | WAL-G docs default `delete retain FULL 0` (manual deletion) | Daily base backups with 7-backup retention (≈1 week PITR coverage) | Vendor expects retention to be operator-defined; paved road pins a baseline aligned with SOC2 evidence horizon |
| Parallelism | WAL-G docs default `WALG_UPLOAD_CONCURRENCY=16`, `WALG_DOWNLOAD_CONCURRENCY=10` | `WALG_UPLOAD_CONCURRENCY=8`, `WALG_DOWNLOAD_CONCURRENCY=8` | Tuned down for small VPS CPU + S3-compatible local object store; vendor defaults assume cloud S3 |
| Restore drill cadence | WAL-G docs do not prescribe restore testing | Mandatory quarterly restore-to-fresh-VPS drill | Untested backups = broken backups; vendor leaves DR validation to operator |

## Artifacts

- This AgDR
- WAL-G GitHub: <https://github.com/wal-g/wal-g>
- WAL-G v3.0.8 release announcement (PostgreSQL.org news): <https://www.postgresql.org/about/news/wal-g-308-released-3219/>
- WAL-G storage backends documentation (S3-compatible): <https://wal-g.readthedocs.io/STORAGES/>
- Christophe Pettus — "After pgBackRest" (2026-04-30, post-archival guidance): <https://thebuild.com/blog/2026/04/30/after-pgbackrest/>
- Christophe Pettus — "Notice of Obsolescence" (pgBackRest archival, 2026-04-27): <https://thebuild.com/blog/2026/04/27/notice-of-obsolescence/>
- Percona Community — "pgBackRest is archived, what now?" (2026-04-28): <https://percona.community/blog/2026/04/28/pgbackrest-is-archived-what-now/>
- Zalando Spilo (production validator, WAL-G default): <https://github.com/zalando/spilo>
- Zalando postgres-operator (production validator): <https://github.com/zalando/postgres-operator>
- CloudNativePG (CNCF) — backup integrations including WAL-G: <https://github.com/cloudnative-pg/cloudnative-pg>
- WAL-G encryption guide (libsodium): <https://thedatabaseme.de/2023/02/19/a-pinch-of-salt-encrypt-wal-g-postgresql-backups/>
- Bytebase — Top Open-Source Postgres Backup Solutions in 2026: <https://www.bytebase.com/blog/top-open-source-postgres-backup-solution/>
- HN pgBackRest archival thread (47919997): <https://news.ycombinator.com/item?id=47919997>
- Companion decision: [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) (pg_back logical layer)
- Related decisions: [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (PostgreSQL), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (encryption keys via OVH Secret Manager), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting), [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (S3-compatible object storage layer)
- OLS reference: OLS (lines 104-105 — WAL-G v3.0.8 in production, MinIO buckets `ols-wal-archive` + `ols-db-backups`, RPO ≤ 60s, daily base backups + 7-day retention) — direct continuity
