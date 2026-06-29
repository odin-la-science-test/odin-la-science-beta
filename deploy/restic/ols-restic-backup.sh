#!/usr/bin/env bash
# OLS host-level restic backup — implements AgDR-0089 (restic + offsite object
# storage, 3-2-1-1-0) adapted to OLS's single-VPS docker-volume layout.
#
# Repo-agnostic: the target repo + credentials come from the EnvironmentFile the
# systemd instance loads (restic-backup@local / restic-backup@offsite), so the
# SAME script drives both the local leg (active) and the offsite leg (prepared;
# activated at beta by filling restic-offsite.env + enabling its timer).
#
# This is the OLS *implementation* of AgDR-0089. The paved-road reference template
# lives next door in backup.sh (kept byte-identical to the AgDR); it hardcodes
# host paths that do not exist on OLS (/etc/openbao, /etc/forgejo, ...), so OLS
# drives paths via $RESTIC_BACKUP_PATHS instead. Candidate align-paved upstream:
# make backup.sh path-driven so consumers can reuse it directly.
#
# Required env: RESTIC_REPOSITORY, RESTIC_PASSWORD_FILE
# For S3/OVH repos also: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
set -euo pipefail

: "${RESTIC_REPOSITORY:?set in the EnvironmentFile (local path or s3:...)}"
: "${RESTIC_PASSWORD_FILE:?path to the repo password file}"

readonly TAG="${RESTIC_TAG:-ols-host}"
readonly EXCLUDE_FILE="${RESTIC_EXCLUDE_FILE:-/opt/ols/restic/exclude.list}"
# Space-separated paths. OLS keeps all stateful data in docker volumes; /etc/caddy
# is host-level (Caddy runs on the host); /opt/ols holds compose + .env + scripts.
readonly BACKUP_PATHS="${RESTIC_BACKUP_PATHS:-/var/lib/docker/volumes /etc/caddy /opt/ols}"

log() { echo "[$(date -u '+%Y-%m-%dT%H:%M:%SZ')] $*"; }

# Create the repo on first run (idempotent — `restic cat config` succeeds iff inited).
restic cat config >/dev/null 2>&1 || { log "init repo $RESTIC_REPOSITORY"; restic init; }

log "backup -> $RESTIC_REPOSITORY (paths: $BACKUP_PATHS)"
# shellcheck disable=SC2086  # BACKUP_PATHS is intentionally word-split into args
restic backup --verbose --retry-lock 15m --tag "$TAG" \
  --exclude-caches --exclude-file "$EXCLUDE_FILE" $BACKUP_PATHS

log "retention (GFS) + prune"
restic forget --prune \
  --keep-daily 7 --keep-weekly 5 --keep-monthly 12 --keep-yearly 3

# Integrity: read-verify a 10% subset weekly (Sunday); structural check otherwise.
if [[ "$(date +%u)" == "7" ]]; then
  log "weekly integrity check (read-data 10%)"
  restic check --read-data-subset=10%
else
  log "structural integrity check"
  restic check
fi

# Prometheus node-exporter textfile metric (AgDR-0089 monitoring). Written only on
# success (set -e aborts earlier on failure, leaving the timestamp stale -> the
# ResticBackupStale alert fires). Inert until node-exporter has a textfile collector
# configured (--collector.textfile.directory) — see README "Monitoring".
TEXTFILE_DIR="${RESTIC_TEXTFILE_DIR:-/var/lib/node_exporter/textfile_collector}"
if [[ -d "$TEXTFILE_DIR" ]]; then
  metric_tmp="$(mktemp "${TEXTFILE_DIR}/restic-backup.prom.XXXXXX")"
  repo_bytes="$(restic stats latest --mode raw-data --json 2>/dev/null | sed -n 's/.*"total_size":\([0-9]*\).*/\1/p')"
  {
    echo "# HELP restic_backup_last_success_timestamp_seconds Unix time of the last successful restic backup."
    echo "# TYPE restic_backup_last_success_timestamp_seconds gauge"
    echo "restic_backup_last_success_timestamp_seconds{tag=\"${TAG}\"} $(date +%s)"
    echo "# HELP restic_backup_repo_size_bytes Raw-data size of the restic repository."
    echo "# TYPE restic_backup_repo_size_bytes gauge"
    echo "restic_backup_repo_size_bytes{tag=\"${TAG}\"} ${repo_bytes:-0}"
  } > "$metric_tmp"
  chmod 0644 "$metric_tmp"
  mv -f "$metric_tmp" "${TEXTFILE_DIR}/restic-backup.prom"
fi

log "done"
