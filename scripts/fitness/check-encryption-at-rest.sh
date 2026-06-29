#!/usr/bin/env bash
# AgDR-0234 / AgDR-0132 host-hardening fitness — the data-bearing mount MUST be a
# dm-crypt (LUKS) device. This is a HOST AUDIT (run on the prod host, e.g. from
# deploy/host-baseline/), NOT a per-PR CI gate: the CI runners are not the prod host
# and would false-fail. It therefore SKIPS unless OLS_ENCRYPTION_AUDIT=1 is set.
#
# Usage on prod:  OLS_ENCRYPTION_AUDIT=1 scripts/fitness/check-encryption-at-rest.sh
set -euo pipefail
MOUNT=${1:-/var/lib/docker/volumes}

if [ "${OLS_ENCRYPTION_AUDIT:-0}" != "1" ]; then
  echo "skip: host-only audit (set OLS_ENCRYPTION_AUDIT=1 to enforce on the prod host)"
  exit 0
fi

findmnt -no SOURCE "$MOUNT" >/dev/null 2>&1 || { echo "FAIL: $MOUNT not mounted" >&2; exit 1; }
src=$(findmnt -no SOURCE "$MOUNT")
if lsblk -no TYPE "$src" 2>/dev/null | grep -qx crypt; then
  echo "OK: $MOUNT is backed by a dm-crypt device ($src) — encryption at rest present (AgDR-0234)"
  exit 0
fi
echo "FAIL: $MOUNT ($src) is NOT a dm-crypt device — encryption at rest ABSENT (AgDR-0234)" >&2
exit 1
