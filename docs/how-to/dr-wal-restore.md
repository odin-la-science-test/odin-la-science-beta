---
title: 'Database restore (DR / PITR)'
description: 'PostgreSQL disaster-recovery and point-in-time restore procedures for OLS.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0144']
---

# Database restore (DR / PITR)

PostgreSQL restore procedures for OLS. Two backup levels are available:

| Level                    | Tool                        | RPO     | Usage                                      |
| ------------------------ | --------------------------- | ------- | ------------------------------------------ |
| Level 1 — Logical backup | `postgres-backup` (pg_dump) | ~1h     | Simple full restore                        |
| Level 2 — WAL archiving  | WAL-G + SeaweedFS           | ≤ 1 min | PITR (restore to a specific point in time) |

VPS access required: `ssh debian@137.74.16.99`

---

## Level 1 restore — pg_dump (simple, fast)

### Use case

Full database restore. Maximum data loss: last hourly backup (RPO ~1h).

### List available backups

```bash
ssh debian@137.74.16.99 "docker exec ols-postgres-backup sh -c \
  'source ./env.sh && aws \$aws_args s3 ls s3://\$S3_BUCKET/\$S3_PREFIX/'"
```

### Restore from the latest backup

```bash
ssh debian@137.74.16.99 "docker exec ols-postgres-backup sh /restore.sh"
```

### Restore from a specific timestamp

```bash
ssh debian@137.74.16.99 "docker exec ols-postgres-backup sh /restore.sh 2026-04-24T10:46:56"
```

### Trigger an immediate manual backup

```bash
ssh debian@137.74.16.99 "docker exec ols-postgres-backup sh /backup.sh"
```

---

## Level 2 restore — WAL-G / PITR

### Use case

Restore to a specific point in time (e.g.: "revert to the state at 14:27 before a bug"). Data loss: 0 to 1 minute depending on the target point.

### Prerequisites

The `wal-g-basebackup` container must have completed at least one base backup. Verify:

```bash
ssh debian@137.74.16.99 "docker exec ols-wal-g-basebackup wal-g backup-list"
# Expected output: list of backups with their timestamps
```

### List available base backups

```bash
ssh debian@137.74.16.99 "docker exec ols-wal-g-basebackup wal-g backup-list DETAIL"
```

### Full PITR restore

> **Warning**: this procedure interrupts the service. Notify users if necessary.

```bash
# 1. Stop the backend
ssh debian@137.74.16.99 "cd /opt/ols && docker compose stop backend-nestjs backend-nestjs-staging"

# 2. Stop postgres
ssh debian@137.74.16.99 "cd /opt/ols && docker compose stop postgres"

# 3. Empty the data directory (DESTRUCTIVE — point of no return)
ssh debian@137.74.16.99 "docker run --rm -v ols_postgres_data:/data alpine sh -c 'rm -rf /data/*'"

# 4. Restore the latest base backup
ssh debian@137.74.16.99 "docker run --rm \
  --env-file /opt/ols/.env \
  -e WALG_S3_PREFIX=s3://ols-wal-archive/ \
  -e AWS_ENDPOINT=http://seaweedfs-s3:8333 \
  -e AWS_S3_FORCE_PATH_STYLE=true \
  -e AWS_REGION=us-east-1 \
  -v ols_postgres_data:/var/lib/postgresql/data \
  --network ols_app_net \
  ols-postgres:latest \
  wal-g backup-fetch /var/lib/postgresql/data LATEST"

# 5. (Optional) PITR to a specific point — create recovery.conf
# Replace TIMESTAMP with the target (e.g.: '2026-04-26 14:27:00')
ssh debian@137.74.16.99 "cat > /tmp/recovery.conf << 'EOF'
restore_command = 'wal-g wal-fetch %f %p'
recovery_target_time = 'TIMESTAMP'
recovery_target_action = 'promote'
EOF
docker cp /tmp/recovery.conf ols-postgres:/var/lib/postgresql/data/recovery.conf"

# 6. Restart postgres
ssh debian@137.74.16.99 "cd /opt/ols && docker compose start postgres"

# 7. Verify postgres is healthy
ssh debian@137.74.16.99 "docker compose -f /opt/ols/docker-compose.yml ps postgres"

# 8. Restart the backend
ssh debian@137.74.16.99 "cd /opt/ols && docker compose start backend-nestjs backend-nestjs-staging"
```

### Verify WAL archiving in real time

```bash
# List WAL-G base backups (SeaweedFS S3 backend, AgDR-0090 — replaced MinIO)
ssh debian@137.74.16.99 "docker run --rm --env-file /opt/ols/.env -e WALG_S3_PREFIX=s3://ols-wal-archive/ -e AWS_ENDPOINT=http://seaweedfs-s3:8333 -e AWS_S3_FORCE_PATH_STYLE=true -e AWS_REGION=us-east-1 --network ols_app_net ols-postgres:latest wal-g backup-list | tail -10"

# Force a WAL rotation to test archiving
ssh debian@137.74.16.99 "docker exec ols-postgres psql -U ols_app -c 'SELECT pg_switch_wal();'"
```

### Check PostgreSQL archiving status

```bash
ssh debian@137.74.16.99 "docker exec ols-postgres psql -U ols_app -c \
  \"SELECT last_archived_wal, last_archived_time, last_failed_wal, last_failed_time \
    FROM pg_stat_archiver;\""
```

If `last_failed_wal` is not null → archiving is failing. Check the logs: `docker logs ols-postgres | grep archive`.

---

## Known gaps (to implement)

- **Offsite (3-2-1 rule)**: SeaweedFS (AgDR-0090) is on the same VPS as PostgreSQL. A VPS crash destroys both the backups and the DB simultaneously. Solution: replicate SeaweedFS to an external cloud storage (Backblaze B2, OVH Object Storage), or the restic→OVH S3 offsite per AgDR-0087.
- **Backup encryption**: WAL archives are not encrypted at rest. WAL-G supports AES-256 via `WALG_LIBSODIUM_KEY`.

---

## Current SLA

| Indicator             | Value                | Source                          |
| --------------------- | -------------------- | ------------------------------- |
| RPO Level 1           | ~1h                  | Hourly pg_dump (`@hourly`)      |
| RPO Level 2           | ≤ 1 min              | `archive_timeout=60s`           |
| RTO                   | < 5 min              | DR drill measurement 2026-04-24 |
| Base backup retention | 7 FULL               | WAL-G `delete retain FULL 7`    |
| WAL retention         | Tied to base backups | WAL-G auto-purge                |
| pg_dump retention     | 720 dumps (≈ 30d)    | `postgres-backup` → SeaweedFS   |

Sources: PostgreSQL docs Ch.26 PITR, Google SRE Book, ISO 27001 A.8.13.
