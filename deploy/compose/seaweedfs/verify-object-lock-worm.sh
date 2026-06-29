#!/bin/bash
# WORM acceptance gate for the SeaweedFS Object Lock config (#403 / AgDR-0090 §2.2 of
# docs/runbooks/object-lock-backup-buckets.md).
#
# SeaweedFS 3.95 ships the Object Lock API, but upstream #8350 reports COMPLIANCE-mode
# deletes still SUCCEED (closed not-planned) — so the immutability guarantee on the
# deployed engine is UNVERIFIED and MUST be proven empirically before relied upon.
#
# This drill creates a THROWAWAY bucket with COMPLIANCE Object Lock + a 1-day default
# retention, writes a probe object, then asserts the engine REFUSES to delete it (even as
# admin — COMPLIANCE means no one, not even the account admin, can delete before
# RetainUntilDate). Exit 0 = WORM enforced (gate passes). Exit 1 = #8350 reproduced (gate
# FAILS → fall back to the AgDR-0089 offsite restic layer for the real guarantee; §5).
#
# The throwaway bucket's probe is locked ~1 day and self-expires; nothing pollutes the
# real backup buckets.
set -euo pipefail
cd "$(dirname "$0")"

ENV_FILE="${ENV_FILE:-/opt/ols/.env}"
# shellcheck disable=SC1090
set -a; source "$ENV_FILE"; set +a

export AWS_ACCESS_KEY_ID="${MINIO_ROOT_USER}"
export AWS_SECRET_ACCESS_KEY="${MINIO_ROOT_PASSWORD}"
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-us-east-1}"
ENDPOINT="${S3_ENDPOINT:-http://seaweedfs-s3:8333}"
# Deterministic-ish name (caller may pass DRILL_SUFFIX in CI); avoids argless date in libs.
BUCKET="ols-worm-drill-${DRILL_SUFFIX:-manual}"
KEY="probe.txt"

aws() { command aws --endpoint-url "$ENDPOINT" "$@"; }
fail() { echo "✗ WORM GATE FAILED: $1" >&2; echo "  → SeaweedFS COMPLIANCE Object Lock does NOT enforce WORM on this engine (upstream #8350)." >&2; echo "  → Do NOT claim SOC2 immutability on the SeaweedFS layer; rely on the AgDR-0089 offsite restic backstop (runbook §5)." >&2; exit 1; }

echo "→ drill bucket: $BUCKET (COMPLIANCE, 1-day default retention)"
aws s3api create-bucket --bucket "$BUCKET" --object-lock-enabled-for-bucket
aws s3api put-object-lock-configuration --bucket "$BUCKET" \
  --object-lock-configuration '{"ObjectLockEnabled":"Enabled","Rule":{"DefaultRetention":{"Mode":"COMPLIANCE","Days":1}}}'

echo "→ writing locked probe object…"
printf 'worm-drill-probe' | aws s3api put-object --bucket "$BUCKET" --key "$KEY" --body /dev/stdin >/dev/null
VID=$(aws s3api list-object-versions --bucket "$BUCKET" --prefix "$KEY" \
  --query 'Versions[0].VersionId' --output text)
echo "  probe versionId: $VID"

# Confirm the engine reports the object as retained under COMPLIANCE.
MODE=$(aws s3api get-object-retention --bucket "$BUCKET" --key "$KEY" --version-id "$VID" \
  --query 'Retention.Mode' --output text 2>/dev/null || echo "NONE")
[ "$MODE" = "COMPLIANCE" ] || fail "object is not under COMPLIANCE retention (got: $MODE) — Object Lock not applied"
echo "  ✓ engine reports COMPLIANCE retention on the probe"

echo "→ THE TEST: attempt to delete the locked version (must be AccessDenied)…"
if aws s3api delete-object --bucket "$BUCKET" --key "$KEY" --version-id "$VID" 2>/tmp/worm-del.err; then
  fail "delete-object on a COMPLIANCE-locked version SUCCEEDED (expected AccessDenied)"
fi
grep -qiE "AccessDenied|forbidden|locked|retention" /tmp/worm-del.err \
  || fail "delete failed but not with an Object-Lock denial: $(cat /tmp/worm-del.err)"

echo
echo "✓ WORM GATE PASSED — SeaweedFS enforces COMPLIANCE Object Lock on this engine."
echo "  (#8350 not reproduced here; backup buckets' immutability is real on the deployed version.)"
