#!/usr/bin/env bash
# AgDR-0211 — Vale prose/terminology fitness function (docs-quality).
# `vale sync` pulls external packages (none required — OLS ships its own styles/OLS);
# then lints the current-state Diátaxis docs per .vale.ini. Skips gracefully when the
# vale binary is absent locally (CI installs it via the official action).
set -euo pipefail
cd "$(dirname "$0")/../.."
if ! command -v vale >/dev/null 2>&1; then
  echo "vale not installed — skipping (installed in CI). Per AgDR-0211."
  exit 0
fi
vale sync >/dev/null 2>&1 || true
vale docs/
