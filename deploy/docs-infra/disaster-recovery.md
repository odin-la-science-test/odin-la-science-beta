# Disaster Recovery — OLS

## ⚠️ Actual deployment state (audit 2026-05-21)

This runbook describes the **target**. State actually deployed on prod (`137.74.16.99`):

- ✅ **PostgreSQL covered (3 layers)**: `postgres-backup` container (`pg_dump -Fc -Z9` hourly → SeaweedFS `ols-db-backups`, RPO 1h) + `wal-g-basebackup` (continuous WAL archiving, PITR) + daily cron `backup.sh` (dump `ols` + `ols_staging` → `/opt/ols/backups/`, local, 30-day rotation).
- ✅ **`restore.sh` deployed + DR drill validated** (`--latest --verify` PASSES, restore into isolated database). The Postgres superuser is `ols_app` → **run by sourcing `.env`**: `set -a; . /opt/ols/.env; set +a; /opt/ols/scripts/restore.sh --latest --verify`.
- ⚠️ **The cron runs the MINIMAL version of `backup.sh`** (`ols` + `ols_staging` only). The full repo version (`deploy/compose/scripts-infra/backup.sh`) now dumps **every non-template database** (GlitchTip, Forgejo, Metabase, …) — wire it + `backup-health-check.sh` (`30 3`) at the same time. **Object store is NOT backed up via local tar** (the legacy MinIO-era `minio_*.tar.gz` path is retired): the SeaweedFS volumes are covered by host-level restic (below), and `restore.sh` is database-only.
- ✅ **Host-level restic (local leg) DEPLOYED (2026-05-21)**: `restic-backup@local.timer` (daily ~02:30) backs up all docker volumes + `/etc/caddy` + `/opt/ols` to `/opt/ols/restic-repo` (encrypted, deduplicated, ~9.7 GB), GFS retention + `restic check`; restore tested OK. Covers what **nothing** covered before (Forgejo, SeaweedFS uploads, Grafana, etc.). See [`../restic/README.md`](../restic/README.md).
- ✅ **Offsite restic → OVH = ACTIVE**: `restic-backup@offsite.timer` is enabled and active; `/etc/ols/restic-offsite.env` is provisioned (root-only) and the offsite leg runs cleanly (verified 2026-06-11, last run succeeded). This is the real fix for the SPOF — at least one copy now lives off the VPS. Remaining hygiene: confirm the encryption key is escrowed off-VPS and that the OVH bucket key is append-only.
- ✅ **Alerting via Prometheus/Grafana (#405)**: `backup-health-check.sh` writes node-exporter textfile metrics (`pg_backup_last_success_timestamp_seconds`, `pg_backup_health_check_success`) → `PgBackupStale` (>25h) + `PgBackupHealthCheckFailing` alert rules in [`../compose/monitoring/alerts/backup.yml`](../compose/monitoring/alerts/backup.yml), routed through the **same** Grafana alerting path as `ResticBackupStale` (AgDR-0088 §Monitoring / AgDR-0124). Replaces the dead GlitchTip channel (`GLITCHTIP_DSN` was never set in `.env`). Active after the next deploy syncs the script + rules and Prometheus reloads.

## Recovery objectives

| Metric                             | Value        | Justification                                         |
| ---------------------------------- | ------------ | ----------------------------------------------------- |
| **RPO** (Recovery Point Objective) | 1 hour       | Hourly dumps via `postgres-backup` to SeaweedFS       |
| **RTO** (Recovery Time Objective)  | < 30 minutes | Manual restore from local backup + restart containers |

---

## Backup architecture

| Component                 | Frequency    | Retention         | Storage                                                                    |
| ------------------------- | ------------ | ----------------- | -------------------------------------------------------------------------- |
| PostgreSQL OLS (hourly)   | `@hourly`    | 720 dumps (≈ 30d) | SeaweedFS bucket `ols-db-backups` (service `postgres-backup`)              |
| PostgreSQL OLS (daily)    | `0 3 * * *`  | 30 days           | Local `/opt/ols/backups/`                                                  |
| PostgreSQL GlitchTip      | `0 3 * * *`  | 30 days           | Local `/opt/ols/backups/`                                                  |
| SeaweedFS volumes (files) | daily ~02:30 | GFS (restic)      | Host restic repo `/opt/ols/restic-repo` (`restic-backup@local`, AgDR-0089) |

Daily healthcheck (freshness + integrity): `30 3 * * * /opt/ols/scripts/backup-health-check.sh`

---

## Restore procedures

### Case 0 — Destructive schema reset on staging (MUST preserve real accounts)

Staging holds **real accounts** (the PO's and testers'), not just seed data — a schema
cutover that wipes the database (build-phase `DROP SCHEMA` + `migrate deploy`) must
carry the accounts across. Lesson from the 2026-06-12 org-ownership cutover: the wipe
was backed up but accounts were only restored after the PO noticed login failing.
Procedure (server-side only — user PII must never transit through an agent transcript):

```bash
# 1. ALWAYS dump before any wipe (pg_dump custom or plain, keep on the host)
docker exec ols-staging-postgres pg_dump -U ols_app -d ols | gzip > /tmp/ols-staging-backup-$(date +%Y%m%d).sql.gz

# 2. Wipe + replay the migration chain + seed (test accounts only)
docker exec ols-staging-postgres psql -U ols_app -d ols -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
docker exec ols-staging-backend sh -lc "node_modules/.bin/prisma migrate deploy"
# seed: run from a dev checkout through an SSH tunnel (prod image has no ts-node)

# 3. Re-insert the real accounts from the dump (users table is schema-stable):
#    extract the `COPY public.users` block, load into a temp table, INSERT the rows
#    whose email is not already present (keeps password hashes), then create the
#    personal lab (Organization + OWNER/ACTIVE membership) for every user without
#    an ACTIVE membership — required by AgDR-LOCAL-0038/0006 for org-scoped pages.
#    Use dollar-quoted SQL literals ($$ACTIVE$$) when piping through ssh.
```

### Case 1 — Loss of the OLS PostgreSQL database

```bash
# On the prod server
ssh debian@137.74.16.99

# 1. Identify the most recent backup
ls -lht /opt/ols/backups/ols_*.sql.gz | head -5

# 2. Verify integrity before restoring
gzip --test /opt/ols/backups/ols_YYYYMMDD_HHMMSS.sql.gz

# 3. Run the restore (replace with the actual filename)
/opt/ols/scripts/restore.sh --db /opt/ols/backups/ols_YYYYMMDD_HHMMSS.sql.gz

# OR from the hourly dumps in SeaweedFS (if the local backup is too old):
# the postgres-backup service writes them to the `ols-db-backups` bucket on
# SeaweedFS (s3 endpoint seaweedfs-s3:8333). Pull the desired dump via the S3
# API into /opt/ols/backups/, then restore as above.
```

**Impact**: backend downtime for the duration of the restore (typically < 5 min for a normal-sized dump).

### Case 2 — Loss of object-store files (avatars, documents, attachments)

The object store (SeaweedFS) is recovered from **host-level restic**, which backs
up the SeaweedFS docker volumes (`seaweedfs_volume`, `seaweedfs_filer`,
`seaweedfs_master`). See [`../restic/README.md`](../restic/README.md). There is no
local tar backup of the object store (the legacy MinIO-era path is retired).

```bash
ssh debian@137.74.16.99

# Inspect snapshots, then restore the SeaweedFS volume(s) from the chosen snapshot
restic -r /opt/ols/restic-repo snapshots
# (stop the ols-seaweedfs stack, restore the volume paths, restart)
```

**Impact**: object-store downtime for the duration of the restore (containers that depend on it may show temporary errors).

### Case 3 — Total loss (DB + object store)

```bash
# Database — most recent local dump
/opt/ols/scripts/restore.sh --latest
# Object store — restore the SeaweedFS volumes from restic (see Case 2)
```

`restore.sh --latest` restores the most recent **database** dump (backend stopped
then restarted automatically). The object store is restored separately from restic.

### Dry-run mode (verification without modification)

```bash
/opt/ols/scripts/restore.sh --dry-run --latest
```

Prints the commands that would be executed without making any changes.

---

## DR Drill — monthly test procedure

The DR drill validates that a backup can actually be restored without touching the production database.

```bash
ssh debian@137.74.16.99

# Database DR drill on the most recent dump
/opt/ols/scripts/restore.sh --latest --verify
```

The `--verify` flag:

1. Creates a temporary database `ols_verify_TIMESTAMP`
2. Restores the backup into it
3. Verifies accessibility and the main tables (`User`, `Bacteria`, `Mushroom`)
4. Drops the temporary database

Expected output on success:

```
=== DR Drill PostgreSQL: PASS ===
```

**Recommended frequency**: once per month (first Monday of the month, for example).

**If the drill fails**: create a GitHub issue `[SEV1] DR Drill FAIL YYYY-MM-DD` with the full script output. Check the `postgres-backup` service logs and trigger a manual backup if necessary.

---

## Automatic healthcheck

The `backup-health-check.sh` script runs as a daily cron after the backup:

```
# crontab -e (on the prod server)
0 3 * * *  /opt/ols/scripts/backup.sh
30 3 * * * /opt/ols/scripts/backup-health-check.sh
```

It verifies:

- Age of the last OLS backup < 26h (2h tolerance on the daily cron)
- gzip integrity of the latest dump
- Sends a GlitchTip alert if any check fails

Exit codes: `0` = OK, `1` = backup missing or too old, `2` = backup corrupted.

---

## Escalation

| Condition                                    | Action                                                                 |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| Stale or missing backup (healthcheck exit 1) | Check `docker logs ols-postgres-backup`, re-run `backup.sh` manually   |
| Corrupted backup (healthcheck exit 2)        | Check disk (`df -h`), identify the cause, force a new backup           |
| DR drill FAIL                                | GitHub issue `[SEV1]`, notify PO                                       |
| RTO exceeded (> 30 min)                      | GitHub issue `[SEV1]`, notify PO via `gabriel.nicolas.mille@gmail.com` |

---

_Last updated: 2026-06-09 (object-store backup reconciled to restic; legacy MinIO-tar path retired)_
