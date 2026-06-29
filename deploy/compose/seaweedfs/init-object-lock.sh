#!/bin/bash
# Create the SeaweedFS backup buckets with S3 Object Lock (WORM) in COMPLIANCE mode.
#
# AgDR-0090 (#403): backup buckets must be immutable (SOC2 CC6.1/CC6.7 — a leaked S3 key
# cannot delete the backup history). SeaweedFS Object Lock is enable-at-CREATE-only and
# requires versioning (per the official S3-Object-Lock-and-Retention wiki), so this script
# CREATES the buckets locked — it cannot retrofit an existing plaintext bucket. Run it
# BEFORE the first WAL-G / pg_back write (or as part of the gated recreate cutover in
# docs/runbooks/object-lock-backup-buckets.md §6).
#
# After creating, you MUST run verify-object-lock-worm.sh — on SeaweedFS 3.95 COMPLIANCE
# enforcement is UNVERIFIED (upstream #8350); the drill is the acceptance gate.
#
# Idempotent: a bucket already reporting ObjectLockEnabled is left untouched.
set -euo pipefail
cd "$(dirname "$0")"

ENV_FILE="${ENV_FILE:-/opt/ols/.env}"
# shellcheck disable=SC1090
set -a; source "$ENV_FILE"; set +a

# Admin identity — only Admin can create buckets / set lock config (gen-s3-config.sh).
export AWS_ACCESS_KEY_ID="${MINIO_ROOT_USER}"
export AWS_SECRET_ACCESS_KEY="${MINIO_ROOT_PASSWORD}"
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-us-east-1}"
ENDPOINT="${S3_ENDPOINT:-http://seaweedfs-s3:8333}"
RETENTION_DAYS="${OBJECT_LOCK_RETENTION_DAYS:-365}" # SOC2 evidence floor (AgDR-0090: 12mo min)

BACKUP_BUCKETS=(
  "${WALG_BUCKET:-ols-wal-archive}"   # WAL-G physical (AgDR-0087)
  "${POSTGRES_BACKUP_BUCKET:-ols-db-backups}" # pg_back logical (AgDR-0088)
)

aws() { command aws --endpoint-url "$ENDPOINT" "$@"; }

for b in "${BACKUP_BUCKETS[@]}"; do
  if aws s3api get-object-lock-configuration --bucket "$b" >/dev/null 2>&1; then
    echo "✓ $b already has Object Lock — skipping (idempotent)"
    continue
  fi
  echo "→ creating $b with Object Lock (versioned, COMPLIANCE ${RETENTION_DAYS}d)…"
  # create-bucket with the lock flag also turns on versioning (hard prerequisite).
  aws s3api create-bucket --bucket "$b" --object-lock-enabled-for-bucket
  aws s3api put-object-lock-configuration --bucket "$b" \
    --object-lock-configuration "{\"ObjectLockEnabled\":\"Enabled\",\"Rule\":{\"DefaultRetention\":{\"Mode\":\"COMPLIANCE\",\"Days\":${RETENTION_DAYS}}}}"
  echo "✓ $b created + COMPLIANCE default retention set"
done

echo
echo "Object Lock configured on backup buckets. NEXT (mandatory): ./verify-object-lock-worm.sh"
echo "  (SeaweedFS 3.95 WORM enforcement is unverified — #8350 — the drill is the acceptance gate.)"
