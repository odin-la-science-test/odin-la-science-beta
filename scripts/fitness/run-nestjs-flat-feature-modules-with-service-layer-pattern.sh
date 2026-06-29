#!/usr/bin/env bash
#
# Fitness verifier for AgDR-0067 (NestJS flat feature modules + Service Layer).
#
# Enforces the cross-module-copy-divergence guard added to AgDR-0067 §6: because
# the paved road accepts "some duplication across small modules", the copied
# owner-scoped soft-delete shape MUST stay semantically identical. The specific
# invariant checked here — the one that silently drifted across ~10 services and
# motivated the trip-wire — is that every soft-delete `restore()` gates its lookup
# on `deletedAt: { not: null }`, so restoring a never-deleted row returns 404, not
# a misleading 200.
#
# jscpd (AgDR-0029) counts duplication but cannot assert behavioural equivalence;
# this script asserts the one behaviour that matters for the restore contract.

set -euo pipefail

API_MODULES="apps/api/src/modules"
fail=0

# Every service that exposes a restore() must gate the lookup on a deleted row.
while IFS= read -r f; do
  body=$(awk '/async restore\(/{c=1} c{print} c&&/^  }/{exit}' "$f")
  if echo "$body" | grep -q "findFirst"; then
    if ! echo "$body" | grep -q "deletedAt: { not: null }"; then
      echo "DRIFT: $f — restore() lookup is missing the 'deletedAt: { not: null }' guard"
      echo "       (a non-deleted row would be 'restored' and return 200 instead of 404)"
      fail=1
    fi
  fi
done < <(grep -rl "async restore(" "$API_MODULES" --include="*.service.ts")

if [ "$fail" = "1" ]; then
  echo ""
  echo "FAIL: restore() deleted-row guard drift detected (AgDR-0067 §6)."
  exit 1
fi

echo "OK: every restore() gates on deletedAt: { not: null } (AgDR-0067 §6)."
