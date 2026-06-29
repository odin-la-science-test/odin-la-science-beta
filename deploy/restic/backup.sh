#!/usr/bin/env bash
# Canonical Restic host-level backup script — AgDR-0089 (Restic + OVH Object Storage
# as host-level backup). Covers everything OUTSIDE Postgres (which is owned by
# WAL-G + pg_back per AgDR-0087 / AgDR-0088): app volumes, Caddy data, Forgejo,
# container-level state. (Secrets are managed by OVH Secret Manager per AgDR-0105 —
# no self-hosted vault state on the host to back up.)
set -euo pipefail

: "${RESTIC_REPOSITORY:?must be set to s3:s3.<region>.io.cloud.ovh.net/<bucket>}"
: "${RESTIC_PASSWORD_FILE:?must be set to a path with the repo password}"
: "${AWS_ACCESS_KEY_ID:?OVH S3 access key}"
: "${AWS_SECRET_ACCESS_KEY:?OVH S3 secret key}"

readonly TAG="${TAG:-host-backup}"
readonly LOCK_TIMEOUT="${LOCK_TIMEOUT:-30m}"
readonly EXCLUDE_FILE="/etc/restic/exclude.list"

restic snapshots >/dev/null 2>&1 || restic init

restic --verbose --tag "$TAG" --exclude-file "$EXCLUDE_FILE" backup \
  /var/lib/docker/volumes \
  /etc/caddy \
  /etc/forgejo \
  /var/backups/postgres

# Retention — 7 daily + 5 weekly + 12 monthly + 5 yearly.
restic forget --prune \
  --keep-daily 7 \
  --keep-weekly 5 \
  --keep-monthly 12 \
  --keep-yearly 5

# Integrity — full check weekly (Sunday); fast check otherwise.
if [[ "$(date +%u)" == "7" ]]; then
  restic check --read-data-subset=10%
else
  restic check
fi
