#!/bin/bash
# Vérifie que les backups sont récents et intègres.
# À lancer via cron quotidiennement, APRÈS backup.sh :
#   30 3 * * * /opt/ols/scripts/backup-health-check.sh
#
# Sortie :
#   0 — tout OK
#   1 — backup manquant ou trop ancien
#   2 — backup corrompu (gzip/tar test échoué)
#
# Si GLITCHTIP_DSN est défini, envoie une alerte en cas d'échec.

set -euo pipefail

BACKUP_DIR="/opt/ols/backups"
MAX_AGE_HOURS=26   # tolérance 2h au-delà du cron journalier
GLITCHTIP_DSN="${GLITCHTIP_DSN:-}"
# Prometheus node-exporter textfile metrics (#405 — AgDR-0088 §Monitoring + AgDR-0124).
# Routes backup health into the SAME Grafana alerting path as ResticBackupStale,
# instead of the dead GlitchTip channel (GLITCHTIP_DSN is unset in prod, so its
# alerts went nowhere — disaster-recovery.md flagged it). Inert until the
# node-exporter textfile collector dir exists, exactly like the restic metric.
TEXTFILE_DIR="${PG_BACKUP_TEXTFILE_DIR:-/var/lib/node_exporter/textfile_collector}"

alert() {
  local msg="$1"
  echo "ALERT: $msg" >&2

  # Envoie un événement vers GlitchTip (SDK Sentry-compatible)
  if [[ -n "$GLITCHTIP_DSN" ]]; then
    # Extraire l'URL de capture depuis le DSN (format: https://KEY@HOST/PROJECT_ID)
    local host
    host=$(echo "$GLITCHTIP_DSN" | sed 's|https://[^@]*@||' | sed 's|/[0-9]*$||')
    local proj
    proj=$(echo "$GLITCHTIP_DSN" | grep -oE '/[0-9]+$' | tr -d '/')
    local key
    key=$(echo "$GLITCHTIP_DSN" | sed 's|https://||' | sed 's|@.*||')

    curl -s -X POST "https://${host}/api/${proj}/store/" \
      -H "X-Sentry-Auth: Sentry sentry_version=7, sentry_key=${key}" \
      -H "Content-Type: application/json" \
      -d "{
        \"message\": \"OLS Backup Health Check: ${msg}\",
        \"level\": \"error\",
        \"logger\": \"backup-health-check\",
        \"server_name\": \"$(hostname)\",
        \"extra\": {\"backup_dir\": \"${BACKUP_DIR}\"}
      }" > /dev/null 2>&1 || true
  fi
}

# Emit node-exporter textfile metrics (atomic write, mirrors restic ols-restic-backup.sh).
# Never fails the health check: inert when the collector dir is absent (e.g. local runs).
#   $1 = 1 if the latest dump is fresh + integrity-valid, else 0
#   $2 = unix mtime of the latest dump (empty if none found)
write_metrics() {
  local success="$1" dump_ts="${2:-}"
  [[ -d "$TEXTFILE_DIR" ]] || return 0
  local tmp
  tmp="$(mktemp "${TEXTFILE_DIR}/pg-backup-health.prom.XXXXXX")" || return 0
  {
    echo "# HELP pg_backup_health_check_success 1 if the latest OLS Postgres dump is fresh and integrity-valid, else 0."
    echo "# TYPE pg_backup_health_check_success gauge"
    echo "pg_backup_health_check_success{db=\"ols\"} ${success}"
    echo "# HELP pg_backup_health_check_last_run_timestamp_seconds Unix time of the last backup health-check run."
    echo "# TYPE pg_backup_health_check_last_run_timestamp_seconds gauge"
    echo "pg_backup_health_check_last_run_timestamp_seconds $(date +%s)"
    if [[ -n "$dump_ts" ]]; then
      echo "# HELP pg_backup_last_success_timestamp_seconds Unix mtime of the latest OLS Postgres dump."
      echo "# TYPE pg_backup_last_success_timestamp_seconds gauge"
      echo "pg_backup_last_success_timestamp_seconds{db=\"ols\"} ${dump_ts}"
    fi
  } > "$tmp" 2>/dev/null || { rm -f "$tmp"; return 0; }
  chmod 0644 "$tmp" 2>/dev/null || true
  mv -f "$tmp" "${TEXTFILE_DIR}/pg-backup-health.prom" 2>/dev/null || { rm -f "$tmp"; return 0; }
}

check_file_age() {
  local file="$1"
  local name="$2"

  if [[ ! -f "$file" ]]; then
    alert "Backup ${name} introuvable dans ${BACKUP_DIR}"
    return 1
  fi

  local age_seconds
  age_seconds=$(( $(date +%s) - $(stat -c %Y "$file") ))
  local max_seconds=$(( MAX_AGE_HOURS * 3600 ))

  if [[ $age_seconds -gt $max_seconds ]]; then
    local age_hours=$(( age_seconds / 3600 ))
    alert "Backup ${name} trop ancien: ${age_hours}h (max ${MAX_AGE_HOURS}h)"
    return 1
  fi

  return 0
}

check_integrity() {
  local file="$1"
  local name="$2"

  case "$file" in
    *.sql.gz)
      if ! gzip --test "$file" 2>/dev/null; then
        alert "Backup ${name} corrompu: $file"
        return 2
      fi
      ;;
  esac

  return 0
}

exit_code=0

# --- Vérifier PostgreSQL OLS ---
LATEST_OLS=$(find "$BACKUP_DIR" -maxdepth 1 -name "ols_*.sql.gz" ! -name "ols_staging_*.sql.gz" 2>/dev/null | sort | tail -1)
if ! check_file_age "${LATEST_OLS:-}" "PostgreSQL OLS"; then
  exit_code=1
elif ! check_integrity "$LATEST_OLS" "PostgreSQL OLS"; then
  exit_code=2
else
  echo "OK: PostgreSQL OLS — $(basename "$LATEST_OLS") ($(( ($(date +%s) - $(stat -c %Y "$LATEST_OLS")) / 60 ))min)"
fi

# NB: the object store (SeaweedFS) is NOT backed up via local tar — backup.sh is
# database-only. Object-store durability is covered separately (WAL-G / pg_back
# dumps land in SeaweedFS buckets; AgDR-0089 restic). See the DR-coverage note in
# disaster-recovery.md. The legacy minio_*.tar.gz health check was removed here.

# --- Résumé disque ---
echo ""
echo "Disk usage: $(du -sh "$BACKUP_DIR" 2>/dev/null || echo 'N/A')"
echo "Total files: $(find "$BACKUP_DIR" -name '*.gz' 2>/dev/null | wc -l)"

# Publish the result to Prometheus (#405) before exiting — fresh+valid ⇒ success=1,
# and the latest dump's mtime drives the PgBackupStale (>25h) alert.
DUMP_TS=""
if [[ -n "${LATEST_OLS:-}" && -f "${LATEST_OLS}" ]]; then
  DUMP_TS="$(stat -c %Y "$LATEST_OLS")"
fi
write_metrics "$([[ $exit_code -eq 0 ]] && echo 1 || echo 0)" "$DUMP_TS" || true

if [[ $exit_code -eq 0 ]]; then
  echo ""
  echo "=== Backup health: OK ==="
else
  echo ""
  echo "=== Backup health: FAILED (exit $exit_code) ===" >&2
fi

exit $exit_code
