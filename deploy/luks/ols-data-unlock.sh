#!/usr/bin/env bash
# Boot-time LUKS2 unlock for the OLS data volume — AgDR-0234 / issue #481.
#
# Fetches the LUKS passphrase from OVHcloud KMS (HashiCorp Vault KV2 over mTLS — the
# SAME endpoint, KV2 path convention and cert material as the backend's
# apps/api/src/config/load-secret-manager.ts) into a tmpfs file, opens the LUKS2
# container and mounts it at Docker's data-root, then shreds the key.
#
# FAIL-CLOSED (AgDR-0234 §Consequences): any failure exits non-zero -> the
# ols-data-crypt.service oneshot fails -> docker.service (Requires= + After= this unit,
# see docker.service.d/10-ols-data-crypt.conf) does NOT start, so Postgres never runs
# on a plaintext or locked volume. Manual passphrase at console is intentionally NOT a
# fallback (no-on-call VPS): if OKMS is unreachable the volume simply stays locked.
set -euo pipefail

ENV_FILE=${ENV_FILE:-/opt/ols/.env}
OKMS_DIR=${OKMS_DIR:-/opt/ols/okms}
CONTAINER=${LUKS_CONTAINER:-/opt/ols/data-crypt.luks}
MAPPER=${LUKS_MAPPER:-ols_data}
# Scope = Docker's VOLUMES dir (the data: postgres/forgejo/seaweedfs/observability).
# overlay2 image layers stay plaintext on / — rebuildable, non-sensitive, and keeping
# them out lets the copy fit single-disk headroom (AgDR-0234 sourced scope; runbook §1).
MOUNT=${LUKS_MOUNT:-/var/lib/docker/volumes}
KV_PATH=${LUKS_KV_PATH:-secret/data/ols-luks}
KV_FIELD=${LUKS_KV_FIELD:-luks_data_key}

# Idempotent: already unlocked + mounted -> nothing to do.
if [ -b "/dev/mapper/$MAPPER" ] && mountpoint -q "$MOUNT"; then
  echo "luks-unlock: $MOUNT already unlocked + mounted"; exit 0
fi

ADDR=$(sed -n 's/^OVH_SECRET_MANAGER_ADDR=//p' "$ENV_FILE" | head -1)
[ -n "$ADDR" ] || { echo "luks-unlock: OVH_SECRET_MANAGER_ADDR unset in $ENV_FILE — fail-closed" >&2; exit 1; }

KEYFILE=$(mktemp -p /dev/shm luks.XXXXXX)
trap 'shred -u "$KEYFILE" 2>/dev/null || rm -f "$KEYFILE"' EXIT

curl -fsS --cert "$OKMS_DIR/client.crt" --key "$OKMS_DIR/client.key" --cacert "$OKMS_DIR/ca.crt" \
     "$ADDR/v1/$KV_PATH" \
  | python3 -c "import sys,json; sys.stdout.write(json.load(sys.stdin)['data']['data']['$KV_FIELD'])" \
     > "$KEYFILE" \
  || { echo "luks-unlock: OKMS fetch/parse failed — fail-closed" >&2; exit 1; }
[ -s "$KEYFILE" ] || { echo "luks-unlock: empty LUKS key from OKMS — fail-closed" >&2; exit 1; }

if ! [ -b "/dev/mapper/$MAPPER" ]; then
  cryptsetup open --type luks2 --key-file "$KEYFILE" "$CONTAINER" "$MAPPER"
fi
mountpoint -q "$MOUNT" || mount "/dev/mapper/$MAPPER" "$MOUNT"
echo "luks-unlock: $MOUNT unlocked + mounted via dm-crypt ($MAPPER)"
