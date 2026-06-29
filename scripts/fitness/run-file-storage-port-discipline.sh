#!/usr/bin/env bash
# AgDR-LOCAL-0018 trip-wire (a): file-touching modules must depend on the
# backend-neutral FileStoragePort abstraction, NEVER the concrete MinioService
# S3 client. A direct import of common/minio under apps/api/src/modules is the
# anti-pattern this verifier guards against (it is what makes the documented
# Nextcloud/SeaweedFS backend swap an adapter swap, not a call-site rewrite).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
MODULES="$ROOT/apps/api/src/modules"

# The unambiguous signal: importing from the concrete common/minio/* path.
hits=$(grep -rnE "from '[^']*common/minio/minio" "$MODULES" --include='*.ts' || true)

if [ -n "$hits" ]; then
  echo "FAIL: module(s) import the concrete MinioService instead of FileStoragePort"
  echo "      (AgDR-LOCAL-0018 trip-wire a — inject FileStoragePort from common/storage):"
  echo "$hits"
  exit 1
fi

echo "OK: no module imports common/minio directly; all go through FileStoragePort."
exit 0
