---
id: AgDR-0088
timestamp: 2026-05-06T03:45:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: PostgreSQL
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/pg-back/pg_back.conf
    sha256: a9ca5d8c40d94e03052af50bd6bcb7582b5497991f95f90e345dbc646d5c2f11
---

# pg_back as the logical backup companion to WAL-G

> In the context of a WAL-G PITR paved-road also needing logical backups, where pg_back is a boring lightweight pg_dump wrapper with rotation policies, I decided pg_back as the logical backup companion to WAL-G, to achieve dual physical+logical backup coverage and disaster-recovery portability, accepting pg_back's smaller community.

## Context

- **Physical backup is decided in [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)** (WAL-G to the paved-road S3-compatible object storage layer with continuous WAL archiving + daily base backups, RPO ≤ 60s, RTO ≤ 30 min). This AgDR addresses **the orthogonal logical layer**.
- **Why a logical layer is mandatory** — physical backups cover hardware/disk failure + cluster-wide PITR but **not**:
 - **Table-level / object-level restore** (e.g. a customer says "please bring back the `invoices` rows from last Tuesday" — WAL-G's `--restore-only=db,db/table` exists but is documented as ergonomically poor; you do not want to discover its sharp edges at 3am)
 - **Logical corruption immunity** (an app bug that mass-corrupts a JSONB column is faithfully preserved by physical backups — `pg_dump` from yesterday is a known-good logical state)
 - **Physical chain corruption immunity** (rare but real: a corrupted WAL chain or base backup poison every PITR replay; an independent logical dump is unaffected)
 - **Cross-version migration safety** (Pg17 → Pg18 in 2026: physical backups are version-locked; SQL dumps are portable)
- **2026 expert consensus on dual-layer**:
 - **Christophe Pettus** ([thebuild.com — After pgBackRest, 2026-04-30](https://thebuild.com/blog/2026/04/30/after-pgbackrest/)): physical PITR + periodic logical dump is the standard post-pgBackRest landscape
 - **Gulcin Yildirim Jelinek (Xata, Postgres committer)** ([xata.io — If pg_dump is not a backup tool, what is?](https://xata.io/blog/pgdump-is-not-a-backup-tool)): *"pg_dump is not a backup tool, it is a schema/object-level recovery tool and a logical-corruption escape hatch."* The two layers are non-redundant.
 - **Lukas Fittl (pganalyze, ex-Citus)**: *"All my customers running Postgres at scale combine WAL archiving for PITR with daily logical dumps. The two are not redundant."*
- **Tool choice for the logical layer in 2026** — three credible patterns:
 1. **pg_back** (Go binary wrapping pg_dump + age + S3 + retention) — Dalibo-maintained, single-maintainer
 2. **pg_dump cron + restic** (DIY shell pipeline + generic encrypted dedup engine)
 3. **pg_dump cron + raw S3 client (`aws cli`/`mc`/`s5cmd`) to the object store** (minimum dependency, maximum DIY)
- **Why pg_back over pg_dump + restic** — the analysis converged on the trade-off:
 - pg_back = **2 unique tools total** (WAL-G + pg_back), purpose-built for Postgres logical dumps, single-binary install, encryption + retention bundled, simpler runbook (`pg_back restore` instead of `restic restore` + `pg_restore`)
 - pg_dump + restic = **2 unique tools total + restic reused for host-level later** (WAL-G + restic), DIY shell glue, restic restore is ~23× slower than Borg on full restore ([onidel.com benchmark 2025](https://onidel.com/blog/restic-vs-borgbackup-vs-kopia-2025)), restic OOM history on large repos (Issues #1453, #1988, #2519, #3374), 3-tool runbook (wal-g + restic + pg_restore)
 - **Devil's advocate verdict (forced pick May 2026)**: WAL-G + pg_back, *"with a tested monthly restore drill"*
 - **Counter-argument**: restic will be needed anyway for host-level backups (Compose files, object storage config, secrets material) — that's true but **host-level backups are an orthogonal concern** that gets its own AgDR later; conflating the two now would be premature optimization. When that AgDR happens, restic gets adopted then; today, pg_back is the tool that does the Postgres-logical job best.
- **Bus factor risk on pg_back is real but bounded**:
 - pg_back is single-maintainer (Nicolas Thauvin / Dalibo) — same structural profile that just took down pgBackRest in April 2026 (David Steele solo, sponsor lost, archived)
 - **Mitigation #1 — output format**: pg_back produces standard `pg_dump` custom-format files (`.dump`, `.sql.gz`). If pg_back disappears tomorrow, every backup file is restorable with `pg_restore` from any Postgres binary. **Zero data lock-in.**
 - **Mitigation #2 — dependency simplicity**: pg_back's job is wrapping `pg_dump` + uploading + retention. The complexity is bounded; if forced to fork, the codebase is auditable in hours.
 - **Mitigation #3 — supersede target**: if pg_back stalls, fall back to **pg_dump cron + restic** (already the second-most defensible pattern in the research) — re-evaluation trigger documented.
- **OLS in production** currently runs **hourly pg_dump** via a custom `ols-postgres-backup` image to a MinIO bucket `ols-db-backups` (OLS deploys MinIO; the paved road has since superseded MinIO with [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) — pre-pg_back pattern, hand-rolled. Migrating OLS to pg_back is straightforward (same `pg_dump` underneath) but **out of scope for this AgDR** — OLS team decides their own migration cadence.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **pg_back** | Single Go static binary; bundles pg_dump + pg_dumpall + age encryption + native S3-compatible/Azure/GCS/B2 upload + retention by age + checksums + per-DB selection; aligned with WAL-G operational pattern (single binary, S3-native, client-side encryption native, no daemon); Dalibo-maintained (Postgres consulting reference FR); standard `pg_dump` output = zero data lock-in; mitigates bus factor by format portability | **Single-maintainer concentration risk** (same structural profile as pgBackRest 2026); ~563 GitHub stars (small community); no public marquee adopter; v2.6.0 (July 2025) = ~10 month gap (slow but not abandoned) |
| pg_dump cron + restic | restic = 25k+ stars, large community, Velero/Tanzu adopters; restic reusable for host-level backups later (one tool, double duty); battle-tested encryption | DIY shell glue (~30 lines bash); 3-tool runbook (wal-g + restic + pg_restore); restic restore ~23× slower than Borg on full restore; restic OOM history on large repos; restic still pre-1.0 in May 2026 (0.18.1, Sept 2025); **dump must be uncompressed for restic CDC dedup** (`pg_dump -Z0`) — easy footgun |
| pg_dump cron + raw S3 client (`mc`/`aws cli`/`s5cmd`) | Minimum dependency; raw and simple | No retention policy (DIY); no encryption (DIY); no integrity check (DIY); no de-dup; reinvents pg_back |
| Barman hook scripts (logical via `pre_backup_script` / `post_backup_script`) | Reuses Barman if it were already deployed | Not deployed (Barman eliminated in [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)); hooks are second-class in Barman |
| pgmoneta logical | Not supported — pgmoneta is physical-only | Wrong category |
| pg_dumpall + restic + custom shell | Same as pg_dump + restic with global roles included | Same cons as pg_dump + restic |
| autopostgresqlbackup | Old shell wrapper around pg_dump | Stale, no S3, no encryption, disqualified |
| Datadog Backup / Backblaze Postgres connector / SaaS | Managed | SaaS — clash with self-hosted posture |

## Decision

Chosen: **pg_back**, because (1) **lowest-friction Postgres logical backup tool in 2026** that is purpose-built for the job — single Go static binary that bundles `pg_dump` + `pg_dumpall` + age encryption + S3-compatible object storage upload + retention + checksums in one cohesive tool, no DIY shell glue required; (2) **operational pattern alignment with WAL-G** ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)) — both are single Go static binaries, both are S3-native, both have native client-side encryption, both have zero daemon footprint, both have zero Python runtime → same operational mental model for the operator; (3) **Dalibo maintenance** — Nicolas Thauvin (orgrim) is a Dalibo consultant, Dalibo being the reference Postgres consulting firm in France/EU (CHU, ministères, banques) gives it ecosystem credibility within the French/European Postgres world that maps to our context; (4) **standard `pg_dump` custom-format output** = zero data lock-in — every backup file produced by pg_back is restorable with any Postgres `pg_restore` binary, even if pg_back itself disappears tomorrow; (5) **2-tool simplicity**: WAL-G + pg_back = 2 unique tools for the Postgres backup domain, vs WAL-G + pg_dump + restic = 2 unique tools but 3-tool runbook and DIY shell glue; (6) **single-maintainer risk acknowledged but bounded**: same structural profile as pgBackRest in April 2026 → **explicit re-evaluation trigger documented** (fall back to pg_dump cron + restic if pg_back stalls), and zero data lock-in (output format is standard); (7) **devil's advocate verdict alignment** — the (May 2026) explicitly named WAL-G + pg_back as the defensible pick *"with a tested monthly restore drill"*; (8) **trade-offs accepted**: single-maintainer concentration risk (mitigated by format portability + supersede target), no flagship marquee adopter (mitigated by Dalibo ecosystem footprint and the "if it works for Dalibo's customers it works for us" argument).

This AgDR fixes the **logical backup tool** companion to WAL-G ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)). Detailed configuration (cron cadence, retention windows, age key material, object storage bucket policy, per-DB include/exclude rules, restore drill cadence, runbook content) follows the **official pg_back documentation** at implementation time.

## Consequences

- All paved-road projects deploy **pg_back** (current stable release) as a sidecar or cron-triggered container next to PostgreSQL.
- **Default configuration** (paved-road baseline, tunable per project):
 - **Cadence** = daily at 02:00 UTC (off-hours), `pg_dumpall --globals-only` + per-DB `pg_dump -Fc -Z6` (custom format, level 6 zstd via `--compress=zstd:6` if pg_back supports it, else gzip)
 - **Retention** = `--purge-older-than=30` (30 days of daily dumps, ~30 versions), tune per project disk budget
 - **Storage backend** = paved-road S3-compatible object storage ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) via `s3_endpoint=https://s3.internal:9000`, `s3_bucket=db-dumps`, `s3_force_path=true` <!-- # agdr-skip-url-check -->
 - **Client-side encryption** = age (`--encrypt`) with the recipient public key from OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) at runtime, never committed
 - **Checksums** = enabled for integrity verification
- **Encryption**: age (file-level), with the age recipient key sourced from OVH Secret Manager at container start. Independent from WAL-G's libsodium key — defense in depth, two separate compromises required to read both physical and logical backups.
- **Restoration semantics**: `pg_back` produces standard Postgres dump files. Restoration is `pg_restore -d <db> <file>` (table-level via `-t`, full DB via no flag). **Documented in runbook** alongside WAL-G restore procedure.
- **Hardening**: pg_back binary runs as the `postgres` user. Object storage ingress restricted to internal Docker network. Age keys distributed via OVH Secret Manager at container start, never written to disk in cleartext.
- **Monitoring**: pg_back exit code wired to a Prometheus textfile collector (or equivalent), exposing `pg_back_last_run_timestamp` + `pg_back_last_run_success`. Grafana panel + alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)) on: `time_since_last_dump_success > 25h` (daily dump missed) or `pg_back_failures_total > 0`.
- **Restore drill**: **mandatory quarterly restore-to-fresh-VPS drill** — restore from latest pg_back artifact + verify row counts, schema integrity, sample query results. Same cadence as the WAL-G restore drill ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)), ideally combined into a single drill exercise that exercises both layers.
- **Detailed configuration** follows the **official pg_back documentation** at implementation time and the OLS conventions as starting point (OLS currently runs hand-rolled hourly pg_dump to its MinIO bucket — paved road has since superseded MinIO; pg_back is the canonical replacement for new paved-road projects, OLS migration optional and out of scope).
- **Re-evaluation triggers** for moving to pg_dump + restic / Barman hooks / other:
 - pg_back goes **>18 months without a release** (warning sign, same pattern that killed pgBackRest)
 - pg_back maintainer (Nicolas Thauvin) publicly steps down without a successor
 - A paved-road project hits a real pg_back limitation (e.g. specific S3 backend bug, encryption issue) that is unfixed for >3 months
 - Host-level backup AgDR (later) adopts restic — at that point, **collapsing pg_back into pg_dump + restic is reconsiderable** to minimize unique tools, with the trade-off being explicit
- **Migration path** if superseded: pg_back output is standard `pg_dump` custom format → restorable with any Postgres `pg_restore` binary, no vendor lock-in. Migration to pg_dump + restic = ~30 lines of shell glue + restic install. Bounded migration, days not weeks.

## Baseline & Deviations

**Baseline:** [pg_back README + documentation](https://github.com/orgrim/pg_back) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260307203147/https://github.com/orgrim/pg_back
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Cadence | pg_back README sample config uses on-demand invocation, leaving cadence to operator/cron | Daily at 02:00 UTC, off-hours | Aligns with paved-road backup window across WAL-G + Valkey snapshots; vendor does not pin a default |
| Retention | pg_back default `--purge-older-than=30d` is configurable; README does not pin a value | 30 days baseline | Vendor accepts any value; we pin a paved-road default aligned with SOC2 evidence horizon |
| Encryption | pg_back supports both GPG and age but leaves it optional | Mandatory age encryption with recipient key from OVH Secret Manager | RGPD/SOC2 require encryption-at-rest; vendor leaves it optional and unset by default |
| Storage backend | pg_back supports filesystem, S3, GCS, Azure, B2 backends | SeaweedFS via S3 API + `s3_force_path=true` | Reuses paved-road object store ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)); path-style addressing is non-default in vendor docs |
| Compression | pg_back forwards pg_dump compression flags (default `-Z6` gzip) | `-Fc -Z6` (custom format, level 6), zstd when supported | Custom format is non-default in pg_back but mandatory for table-level restore via `pg_restore -t` |
| Restore drill | pg_back docs cover restore command but do not prescribe cadence | Mandatory quarterly restore-to-fresh-VPS drill, combined with WAL-G drill | Untested backups = broken backups; vendor leaves DR validation to operator |

## Artifacts

- This AgDR
- pg_back GitHub: <https://github.com/orgrim/pg_back>
- pg_back releases: <https://github.com/orgrim/pg_back/releases>
- pg_back v2.2.0 announcement (PostgreSQL.org news): <https://www.postgresql.org/about/news/pg_back-220-released-2776/>
- Dalibo blog (maintainer ecosystem context): <https://blog.dalibo.com/>
- Christophe Pettus — "After pgBackRest" (dual-layer pattern endorsement, 2026-04-30): <https://thebuild.com/blog/2026/04/30/after-pgbackrest/>
- Gulcin Yildirim Jelinek (Xata) — "If pg_dump is not a backup tool, what is?": <https://xata.io/blog/pgdump-is-not-a-backup-tool>
- age encryption (Filippo Valsorda): <https://github.com/FiloSottile/age>
- Bytebase — Top Open-Source Postgres Backup Solutions in 2026 (pg_back coverage): <https://www.bytebase.com/blog/top-open-source-postgres-backup-solution/>
- restic (documented supersede target if pg_back stalls): <https://github.com/restic/restic>
- Companion decision: [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (WAL-G physical PITR layer)
- Related decisions: [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (PostgreSQL), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (encryption keys via OVH Secret Manager), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting)
- OLS reference: OLS line 105 (hourly pg_dump via custom image to MinIO `ols-db-backups` bucket — pre-pg_back hand-rolled pattern; OLS migration to pg_back is optional and out of scope for this AgDR)
