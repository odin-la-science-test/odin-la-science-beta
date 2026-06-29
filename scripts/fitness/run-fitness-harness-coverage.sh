#!/usr/bin/env bash
#
# Meta-fitness verifier (AgDR-0231 corollary / AgDR-0156): a verifier that EXISTS
# but is not wired into the run-all.ts harness is NOT a guard. This asserts every
# standalone verifier under scripts/fitness/ is referenced in run-all.ts — so the
# "a guard exists but nothing runs it" failure mode is mechanically impossible. That
# mode hit repeatedly (run-modulekey-catalogue-sync.sh, the service-layer restore()
# guard, and the five gen-*/run-* stale-gates of #184), each a silently-skipped verifier.
#
# Scope: run-*.sh + check-*.ts + gen-*.ts + run-*.ts.
#
# The earlier carve-out exempting gen-*.ts / run-*.ts is GONE: #569/#575/#184 wired all
# five gen-* stale-gates (gen-agdr-index, gen-operational-surfaces, gen-governance-index,
# gen-verification-catalogue, gen-capability-coverage-manifest) AND both run-*.ts verifiers
# (run-capability-coverage-manifest, run-skill-authoring-discipline) into run-all.ts. A
# generator whose *bare run is the declared CI gate* (AgDR-0200/0215/LOCAL-0033) IS a
# pass/fail verifier here, so the meta-guard now asserts it too.
#
# ALLOWLIST — the only files matched by the globs that are NOT verifiers:
#   - run-all.ts                      the harness itself (it cannot "wire" itself)
#   - run-fitness-harness-coverage.sh this guard (SELF)
# Add to ALLOWLIST only with a one-line justification; an empty entry re-opens the gap.

set -euo pipefail

RUN_ALL="scripts/fitness/run-all.ts"
SELF="run-fitness-harness-coverage.sh"
ALLOWLIST="run-all.ts $SELF"

fail=0
for f in scripts/fitness/run-*.sh scripts/fitness/check-*.ts scripts/fitness/gen-*.ts scripts/fitness/run-*.ts; do
  [ -e "$f" ] || continue # unmatched glob stays literal under no-nullglob; skip it
  b=$(basename "$f")
  case " $ALLOWLIST " in *" $b "*) continue ;; esac
  if ! grep -q "$b" "$RUN_ALL"; then
    echo "UNWIRED VERIFIER: $f exists but is not referenced in $RUN_ALL — wire it into the VERIFIERS array (a guard that never runs is not a guard)."
    fail=1
  fi
done

if [ "$fail" = "1" ]; then
  echo ""
  echo "FAIL: unwired fitness verifier(s) (AgDR-0231 corollary — every verifier must run)."
  exit 1
fi

echo "OK: every run-*.sh / check-*.ts / gen-*.ts / run-*.ts verifier is wired into run-all.ts (AgDR-0231 corollary)."
