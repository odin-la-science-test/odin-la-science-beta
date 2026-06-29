#!/usr/bin/env bash
# AgDR-0200 — markdown cross-file consistency fitness function. Two boring tools
# behind one entry-point (wired into `pnpm fitness:check` via run-all.ts):
#   1. lychee — link integrity: every relative markdown link (including
#      `#heading-slug` fragments) must resolve to a real file/heading. Scope +
#      fragment mode come from lychee.toml (the vendored docs/agdr mirror is excluded
#      — it is maintained upstream in sensa-paved-road). Skips gracefully when the
#      lychee binary is absent locally; CI installs the binary in docs-quality.yml
#      (same convention as run-vale.sh) — #419.
#   2. codegen-with-markers — for each `<regenerator> <target-file>` pair in
#      scripts/codegen/targets.txt, run the regenerator then fail on `git diff`
#      drift (the committed derived section must match its source-of-truth).
set -euo pipefail
cd "$(dirname "$0")/../.."

rc=0

# ── 1. Link integrity (lychee, offline/deterministic) ──
if command -v lychee >/dev/null 2>&1; then
  # --include-fragments=full validates that `[t](./f.md#section)` anchors resolve
  # to a real heading slug (AgDR-0200 §Decision). --offline skips external URLs so
  # the local/pre-commit run is deterministic; the weekly CI cron checks externals.
  lychee --offline --include-fragments=full --no-progress docs/ ./*.md || rc=1
else
  echo "lychee not installed — skipping link check (installed in CI). Per AgDR-0200."
fi

# ── 2. Derived-section drift (codegen-with-markers) ──
registry=scripts/codegen/targets.txt
if [ -f "$registry" ]; then
  while read -r regen target _rest; do
    case "$regen" in '' | \#*) continue ;; esac # skip blanks + comments
    echo "codegen: $regen -> $target"
    if ! eval "$regen"; then
      echo "  regenerator failed: $regen"
      rc=1
      continue
    fi
    if ! git diff --quiet -- "$target"; then
      echo "  DRIFT: $target is stale — run '$regen' and commit the result."
      git --no-pager diff -- "$target" | head -40
      rc=1
    fi
  done <"$registry"
fi

exit $rc
