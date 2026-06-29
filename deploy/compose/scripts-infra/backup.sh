#!/bin/bash
# OLS PostgreSQL backup — ALL databases — rotation 30 jours (AgDR-0210 / 0088).
# Dumps globals (roles/tablespaces) + every non-template database dynamically,
# so co-located service DBs (forgejo, glitchtip, metabase, sonarqube, …) are all
# covered with no hardcoded list to drift. The 2026-05-29 incident showed forgejo
# + metabase were never in this set.
set -euo pipefail

BACKUP_DIR="/opt/ols/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
COMPOSE_DIR="/opt/ols"
source "$COMPOSE_DIR/.env"
PG="docker compose -f $COMPOSE_DIR/docker-compose.yml exec -T postgres"
APP_DB="${POSTGRES_DB:-ols}"

# Globals (roles/tablespaces) — restored before any per-DB dump
$PG pg_dumpall -U "$POSTGRES_USER" --globals-only | gzip > "$BACKUP_DIR/globals_${TIMESTAMP}.sql.gz" \
  || echo "WARNING: globals backup failed"

# Every non-template database (incl. ols_staging if present)
DBS=$($PG psql -U "$POSTGRES_USER" -d postgres -tAc \
  "SELECT datname FROM pg_database WHERE datistemplate = false AND datname <> 'postgres';" | tr -d '\r')
for DB in $DBS; do
  OUT="$BACKUP_DIR/${DB}_${TIMESTAMP}.sql.gz"
  if $PG pg_dump -U "$POSTGRES_USER" "$DB" | gzip > "$OUT" && [[ -s "$OUT" ]]; then
    echo "[$(date)] backup OK: ${DB}_${TIMESTAMP}.sql.gz"
  else
    rm -f "$OUT"
    [[ "$DB" == "$APP_DB" ]] && { echo "FATAL: app DB $DB dump failed"; exit 1; } || echo "WARNING: $DB dump failed"
  fi
done

# Rotation : dumps SQL 30 jours ; tarballs manuels (pre-upgrade, etc.) 7 jours
# (le tarball pre-upgrade Forgejo de 24.8G non purge a rempli le disque le 2026-06-04)
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +30 -delete
find "$BACKUP_DIR" \( -name "*.tar.gz" -o -name "*.tgz" -o -name "*.tar" \) -mtime +7 -delete
echo "[$(date)] all-database backup complete ($(echo "$DBS" | wc -w) DBs + globals)"
