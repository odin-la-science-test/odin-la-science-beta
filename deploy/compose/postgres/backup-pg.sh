#!/bin/sh
# Hourly logical backup to MinIO (level 1 — complements WAL-G continuous archiving,
# level 2). RPO nominal: 1h. Dumps ALL databases: `pg_dumpall --globals-only` for
# roles/tablespaces + per-database `pg_dump -Fc -Z9`. This covers the co-located
# service DBs (forgejo, glitchtip, metabase), not just the app DB — the
# 2026-05-29 incident showed the old single-DB dump left those with no logical backup.
# Aligns with AgDR-0088 (pg_back: DBNAMES=all). Restore: load globals.sql first, then
# pg_restore each <db>.dump.
set -e

TIMESTAMP=$(date -u +%Y%m%d-%H%M%S)
WORKDIR="/tmp/ols-backup-${TIMESTAMP}"
ALIAS="minio-backup"
HOST="${POSTGRES_HOST:-postgres}"
USER="${POSTGRES_USER:-postgres}"
BUCKET="${S3_BUCKET:-ols-db-backups}"
PREFIX="${S3_PREFIX:-postgres}"

cleanup() { rm -rf "${WORKDIR}" ~/.pgpass 2>/dev/null; }
trap cleanup EXIT
mkdir -p "${WORKDIR}"

# .pgpass with wildcard db — lets us connect to the maintenance db and every database
install -m 0600 /dev/null ~/.pgpass
printf '%s:5432:*:%s:%s\n' "${HOST}" "${USER}" "${POSTGRES_PASSWORD}" >> ~/.pgpass

# Configure mc alias (idempotent)
mc alias set "${ALIAS}" \
    "${S3_ENDPOINT:-http://minio:9000}" \
    "${S3_ACCESS_KEY_ID}" \
    "${S3_SECRET_ACCESS_KEY}" \
    --api s3v4 --quiet

# 1. Global objects (roles, tablespaces) — restored before any per-DB dump
pg_dumpall -h "${HOST}" -U "${USER}" --globals-only -f "${WORKDIR}/globals.sql"

# 2. Per-database custom-format dumps (-Fc -Z9), every non-template database
DBS=$(psql -h "${HOST}" -U "${USER}" -d postgres -tAc \
    "SELECT datname FROM pg_database WHERE datistemplate = false;")
for DB in ${DBS}; do
    pg_dump -h "${HOST}" -U "${USER}" -d "${DB}" -Fc -Z 9 -f "${WORKDIR}/${DB}.dump"
    echo "[$(date -u)] dumped ${DB}"
done

# 3. Upload the whole set under a timestamped prefix
mc cp --recursive "${WORKDIR}/" "${ALIAS}/${BUCKET}/${PREFIX}/${TIMESTAMP}/"
echo "[$(date -u)] Backup OK : ${PREFIX}/${TIMESTAMP}/ ($(echo "${DBS}" | wc -w) databases + globals)"

# 4. Retention : remove backup objects older than 30 days
mc find "${ALIAS}/${BUCKET}/${PREFIX}/" --older-than 720h \
    --exec 'mc rm {}' 2>/dev/null || true
