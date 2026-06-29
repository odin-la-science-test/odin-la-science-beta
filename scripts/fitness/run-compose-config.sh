#!/usr/bin/env bash
# AgDR-0100 — validate every deploy compose file parses (structure). Uses
# --no-interpolate so it needs no .env / secrets (CI-safe). Skips if docker absent.
set -euo pipefail
cd "$(dirname "$0")/../.."
if ! command -v docker >/dev/null 2>&1; then
  echo "docker not installed — skipping (runs in CI). Per AgDR-0100."
  exit 0
fi
fail=0
cc_err_tmp="$(mktemp)"
trap 'rm -f "$cc_err_tmp"' EXIT
while IFS= read -r f; do
  if docker compose -f "$f" config --no-interpolate --quiet 2>"$cc_err_tmp"; then
    echo "  OK   $f"
  else
    echo "  FAIL $f"; sed 's/^/       /' "$cc_err_tmp"; fail=1
  fi
done < <(find deploy/compose -name 'docker-compose*.yml' | sort)
[ "$fail" -eq 0 ] && echo "all compose files valid" || true
exit $fail
