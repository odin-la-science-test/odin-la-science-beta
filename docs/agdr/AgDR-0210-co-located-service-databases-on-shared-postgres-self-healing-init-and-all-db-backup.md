---
id: AgDR-0210
timestamp: 2026-05-29T18:30:00Z
agent: claude-code
model: claude-opus-4-8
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
    config: templates/deploy/compose/postgres/init-multiple-databases.sh
    sha256: ba00da7005a4a4667153d3e5f1b8c116940317d2658936a3b8b667a6231e31e8
---

# Co-located service databases on the shared PostgreSQL — self-healing init + all-DB backup

> In the context of AgDR-0083's one-Postgres ecosystem hosting co-located service DBs (forge, error tracker, analytics), facing a volume recreate that orphaned them, I decided `POSTGRES_MULTIPLE_DATABASES` init-script provisioning plus all-database logical backups, to achieve self-healing, accepting an init-script convention.

## Context

- [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) chose a single "one-Postgres ecosystem" and §line "Multi-tenancy strategy … tracked in a future AgDR if a recurring pattern emerges" explicitly deferred the provisioning convention to a later AgDR. The pattern has now emerged.
- That instance hosts the app DB **plus** co-located service databases: Forgejo ([AgDR-0012](AgDR-0012-forgejo-self-hosted-on-ovh-as-vcs-hosting.md)), GlitchTip, Metabase ([AgDR-0149](AgDR-0149-metabase-postgres-domain-events-as-product-analytics.md)), SonarQube.
- The official postgres Docker image only auto-creates the single `POSTGRES_DB` on a fresh data directory. The other databases were created out-of-band, so recreating the data volume orphaned them — a real disk-recovery incident (2026-05-29) left those services unable to start (`database "forgejo" does not exist`).
- The hourly logical backup dumped only `POSTGRES_DB`, so the co-located DBs had no scheduled logical backup — compounding the recovery.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`POSTGRES_MULTIPLE_DATABASES` init script + all-DB backup (chosen)** | Self-healing on fresh init; zero new infra (postgres image hook); community-canonical; backup covers every DB | Init convention must be honoured; init runs only on a fresh data dir (not retroactive) |
| Database-per-service (separate postgres container each) | Strong isolation; independent lifecycle | N× operational overhead (backups, upgrades, monitoring) — contradicts AgDR-0083 one-Postgres ecosystem at our 4-associate scale |
| Manual `CREATE DATABASE` at setup (status quo) | Nothing to build | Not reproducible; volume recreate orphans the DBs (the incident); error-prone |
| Schemas instead of databases | One DB, namespaced | Forgejo/GlitchTip/Metabase each expect their own database in their connection config; rework + non-idiomatic |

## Decision

Chosen: **provision co-located service DBs via a `POSTGRES_MULTIPLE_DATABASES` init script + back up all databases**, because (1) it makes a volume recreate **self-healing** — the exact failure mode of the 2026-05-29 incident; (2) it uses only the official postgres image's `/docker-entrypoint-initdb.d` hook (runs once on a fresh data dir) + the community-canonical `POSTGRES_MULTIPLE_DATABASES` convention — zero new infrastructure, 0 innovation tokens; (3) it stays inside AgDR-0083's one-Postgres ecosystem rather than fragmenting into per-service instances; (4) backup coverage is corrected in the same stroke — logical backups dump **every** database (`pg_dumpall --globals-only` for roles/tablespaces + per-DB `pg_dump -Fc`), aligning with [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) (`pg_back` `DBNAMES=all`).

### Mechanism

- `templates/deploy/compose/postgres/init-multiple-databases.sh` mounted at `/docker-entrypoint-initdb.d/`; reads `POSTGRES_MULTIPLE_DATABASES` (comma-separated) and `CREATE DATABASE … OWNER POSTGRES_USER` for each. Empty value = no-op (app DB only).
- The consumer (e.g. OLS) sets `POSTGRES_MULTIPLE_DATABASES=forgejo,glitchtip,metabase,sonarqube`.
- Logical backup dumps all non-template databases (globals first, then per-DB custom format).

## Consequences

- A fresh postgres volume recreates every co-located DB automatically; services start cleanly.
- Every database is in the logical backup set (restore order: `globals.sql` then `pg_restore` each `<db>.dump`).
- **Not retroactive**: the init script runs only on an *empty* data directory. Adding a new co-located DB to a running instance still needs a one-off manual `CREATE DATABASE` (or a volume recreate). Document the DB in `POSTGRES_MULTIPLE_DATABASES` so the next recreate self-heals.
- The `paved-road.keep=true` volume-label convention ([AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md)) protects the postgres data volume from the prune timer.

## Baseline & Deviations

**Baseline:** [Docker Official Image — PostgreSQL (initialization scripts / `/docker-entrypoint-initdb.d`)](https://hub.docker.com/_/postgres) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260527160900/https://hub.docker.com/_/postgres
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Database creation | Official image auto-creates a single database from `POSTGRES_DB`; no multi-DB env | Add `POSTGRES_MULTIPLE_DATABASES` + an init script that loops `CREATE DATABASE` | The image has no native multi-DB env; the init-script convention is the de-facto community standard for a single instance hosting several service DBs |
| Logical backup scope | `pg_dump` documents single-DB dumps; `pg_dumpall` dumps the whole cluster | `pg_dumpall --globals-only` + per-DB `pg_dump -Fc` | Splits globals from per-DB custom-format dumps (parallel restore, selective recovery) per the PostgreSQL-documented pattern |

## Artifacts

- Init script: `templates/deploy/compose/postgres/init-multiple-databases.sh`
- Compose wiring: `templates/deploy/compose/docker-compose.yml` (`db` service — `POSTGRES_MULTIPLE_DATABASES` env + initdb.d mount)
- Related: [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (one-Postgres ecosystem — this AgDR is the deferred provisioning convention), [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) (pg_back all-DB logical backup), [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (WAL-G PITR), [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md) (volume keep-label)

External sources:

- [Docker Official Image — PostgreSQL (`/docker-entrypoint-initdb.d` initialization)](https://hub.docker.com/_/postgres)
- [PostgreSQL docs — `pg_dumpall` (`--globals-only`)](https://www.postgresql.org/docs/current/app-pg-dumpall.html)
- [PostgreSQL docs — `pg_dump` (custom format `-Fc`)](https://www.postgresql.org/docs/current/app-pgdump.html)
- [mrts/docker-postgresql-multiple-databases — the `POSTGRES_MULTIPLE_DATABASES` init-script convention](https://github.com/mrts/docker-postgresql-multiple-databases)
- [PostgreSQL docs — SQL Dump / backup-dump (restore globals before per-DB)](https://www.postgresql.org/docs/current/backup-dump.html)
