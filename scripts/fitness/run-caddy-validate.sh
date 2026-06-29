#!/usr/bin/env bash
# AgDR-0103 — validate the edge Caddyfile parses (config validity, not just the
# template SHA pin). Skips gracefully if caddy is absent locally (installed in CI).
set -euo pipefail
cd "$(dirname "$0")/../.."
if ! command -v caddy >/dev/null 2>&1; then
  echo "caddy not installed — skipping (installed in CI). Per AgDR-0103."
  exit 0
fi
caddy validate --config deploy/caddy/Caddyfile --adapter caddyfile
