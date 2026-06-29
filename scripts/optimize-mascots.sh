#!/usr/bin/env bash
# Decimate + texture-resize the landing mascots.
#
# Why this exists: each mascot ships ~150k tris + 3× 2048² textures, displayed in a
# 56-px field. Result is ~270 MB of VRAM and 5 MB transfer for 4 decorative icons.
# This script crushes geometry to ~5% and textures to 256 px (still 4× display res),
# then re-encodes meshes with meshopt (matches MeshoptDecoder already wired in the
# loader). Re-run after re-exporting from Blender; commit the resulting .glb files.
set -euo pipefail

cd "$(dirname "$0")/.."

ASSETS=apps/web/src/assets/landing
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

for mascot in atom bacteria flask mushroom; do
  src="$ASSETS/mascot-$mascot.glb"
  out="$ASSETS/mascot-$mascot.glb"
  echo "=== $mascot ==="
  pnpm dlx @gltf-transform/cli weld     "$src"          "$TMP/$mascot.1.glb"
  pnpm dlx @gltf-transform/cli simplify "$TMP/$mascot.1.glb" "$TMP/$mascot.2.glb" --ratio 0.05 --error 0.005
  pnpm dlx @gltf-transform/cli resize   "$TMP/$mascot.2.glb" "$TMP/$mascot.3.glb" --width 256 --height 256
  pnpm dlx @gltf-transform/cli prune    "$TMP/$mascot.3.glb" "$TMP/$mascot.4.glb"
  pnpm dlx @gltf-transform/cli dedup    "$TMP/$mascot.4.glb" "$TMP/$mascot.5.glb"
  pnpm dlx @gltf-transform/cli meshopt  "$TMP/$mascot.5.glb" "$out" --level medium
  echo "$mascot: $(stat -c%s "$src" 2>/dev/null || stat -f%z "$src") bytes -> $(stat -c%s "$out" 2>/dev/null || stat -f%z "$out") bytes"
done
