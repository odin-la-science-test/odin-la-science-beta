#!/bin/bash
# Generate SeaweedFS s3.json from the deploy .env credentials, so no secrets live in git.
# Run on the host from this directory before `docker compose -f docker-compose.seaweedfs.yml up -d`.
#
# AgDR-0090 least-privilege (#403): instead of ONE shared "ols" admin key used by the app,
# the backups and ops alike, define PER-SERVICE identities with scoped actions:
#   - ols       : Admin — provisioning / migration / break-glass (RETAINED so the cutover is
#                 non-breaking; today every service still authenticates as this until rewired).
#   - ols-app   : the backend app — Read/Write/List/Tagging, NO Admin (cannot delete buckets /
#                 change config). Added once S3_APP_ACCESS_KEY/SECRET are minted.
#   - ols-backup: WAL-G + pg_back — Read/Write/List on the backup buckets. Added once
#                 S3_BACKUP_ACCESS_KEY/SECRET are minted.
#
# Bucket layout (AgDR-LOCAL-0018): app = ols-files, ols-notes, ols-quickshare, ols-mail,
# chat-files ; backups = ols-wal-archive, ols-db-backups.
#
# REMAINING CUTOVER (gated, follow-up — keeps this script non-breaking):
#   1. Mint the ols-app / ols-backup key pairs in the secret manager (AgDR-0105) and set
#      S3_APP_* / S3_BACKUP_* in the host .env (PO).
#   2. Point each service at its own key in the (spr-managed) compose: backend -> S3_APP_*,
#      WAL-G / pg_back -> S3_BACKUP_* (an spr-template change), then drop "ols" from the
#      services' env so only ops uses it.
#   3. Apply Object Lock (immutability) on the backup buckets (ols-wal-archive,
#      ols-db-backups) at provisioning.
#   4. Per-BUCKET action scoping ("Read:<bucket>") — confirm the exact SeaweedFS IAM syntax
#      against the official docs before tightening beyond the per-identity split above.
set -euo pipefail
cd "$(dirname "$0")"
ENV_FILE="${ENV_FILE:-/opt/ols/.env}"
# shellcheck disable=SC1090
set -a; source "$ENV_FILE"; set +a

emit_identity() { # name accessKey secretKey actionsJson
  printf '    {\n      "name": "%s",\n      "credentials": [\n        { "accessKey": "%s", "secretKey": "%s" }\n      ],\n      "actions": %s\n    }' \
    "$1" "$2" "$3" "$4"
}

identities=()
# Admin/ops identity — always present (provisioning, migration, break-glass).
identities+=("$(emit_identity ols "${MINIO_ROOT_USER}" "${MINIO_ROOT_PASSWORD}" '["Admin", "Read", "Write", "List", "Tagging"]')")

# App identity — added when its dedicated key is minted (no Admin).
if [ -n "${S3_APP_ACCESS_KEY:-}" ] && [ -n "${S3_APP_SECRET_KEY:-}" ]; then
  identities+=("$(emit_identity ols-app "${S3_APP_ACCESS_KEY}" "${S3_APP_SECRET_KEY}" '["Read", "Write", "List", "Tagging"]')")
fi

# Backup identity — added when its dedicated key is minted (no Admin, no Tagging).
if [ -n "${S3_BACKUP_ACCESS_KEY:-}" ] && [ -n "${S3_BACKUP_SECRET_KEY:-}" ]; then
  identities+=("$(emit_identity ols-backup "${S3_BACKUP_ACCESS_KEY}" "${S3_BACKUP_SECRET_KEY}" '["Read", "Write", "List"]')")
fi

joined=$(printf '%s,\n' "${identities[@]}")
joined=${joined%,} # $(...) already stripped the trailing newline; drop the last comma so the JSON is valid

cat > s3.json <<JSON
{
  "identities": [
${joined}
  ]
}
JSON
chmod 600 s3.json
echo "s3.json generated (${#identities[@]} identit$([ "${#identities[@]}" -eq 1 ] && echo y || echo ies)) from ${ENV_FILE}"
