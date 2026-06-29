#!/usr/bin/env bash
#
# Fitness verifier for AgDR-LOCAL-0007 trip-wire (c): the frontend module registry
# and the backend module catalogue must stay in sync. Specifically, every frontend
# `moduleKey` MUST resolve to a key in the backend `module-catalogue.ts` — otherwise
# the module dangles server-side (access correlation, AI-egress allow-list, hub
# resolution all silently fail). This is the invariant that the `HUGIN_BIOTOOLS`
# orphan violated.
#
# Forward direction only (frontend ⊆ backend): backend-only keys (e.g. a backend
# concept with no frontend feature module) are legitimate and not flagged.

set -euo pipefail

CATALOGUE="apps/api/src/modules/module-access/module-catalogue.ts"
ENTITY_VOCAB="apps/api/src/modules/module-access/entity-vocabulary.ts"
FEATURES_GLOB="apps/web/src/features/*/definition.ts"

# Backend catalogue keys = every single-quoted token INSIDE the keyset arrays
# (lines between a `*_KEYS = [` opener and its closing `]`), NOT the whole file —
# otherwise quoted words in comments ('product', 'system', 'cross-cutting',
# 'shared-service', 'ask', …) leak into the allow-set and the orphan check can
# false-pass. The awk strips // comments before extracting tokens, so a trailing
# comment inside the block cannot reintroduce the over-match either.
backend_keys=$(awk '
  /_KEYS *= *\[/ { f=1 }
  f {
    line=$0; sub(/\/\/.*/, "", line); print line
  }
  f && /\]/ { f=0 }
' "$CATALOGUE" | grep -oE "'[a-z0-9-]+'" | tr -d "'" | sort -u)

# The canonical morph-map vocabulary (AgDR-0231 / LOCAL-0008) = backend module keys
# ∪ the entity-specific slugs that differ from their module key (bacterium, fungus,
# inventory-item, sop-procedure, shared-item).
specific_slugs=$(awk '/ENTITY_SPECIFIC_SLUGS = \[/{f=1;next} f&&/\]/{f=0} f' "$ENTITY_VOCAB" | grep -oE "'[a-z0-9-]+'" | tr -d "'" | sort -u)
entity_type_slugs=$(printf '%s\n%s\n' "$backend_keys" "$specific_slugs" | sort -u)

fail=0
for f in $FEATURES_GLOB; do
  mk=$(grep -oE "moduleKey: '[^']+'" "$f" | head -1 | sed "s/moduleKey: '//; s/'//")
  [ -z "$mk" ] && continue
  # (1) LOCAL-0007 trip-wire (c): frontend moduleKey ⊆ backend catalogue.
  if ! echo "$backend_keys" | grep -qx "$mk"; then
    echo "ORPHAN: $f — moduleKey '$mk' is absent from the backend module catalogue"
    fail=1
  fi
  # (2) AgDR-0231: the overlay-RESOLVED entity slug (registry.getEntitySlug =
  #     entitySlug ?? moduleKey) MUST be a member of the canonical morph map, so every
  #     cross-cutting overlay (annotation/signet/favorite/audit-trail) write matches
  #     the backend allow-list + the audit projection. This makes the page.tsx ↔
  #     definition.ts plural/singular divergence impossible — `definition.ts`-only
  #     scanning was structurally blind to it.
  es=$(grep -oE "entitySlug: '[^']+'" "$f" | head -1 | sed "s/entitySlug: '//; s/'//" || true)
  resolved="${es:-$mk}"
  if ! echo "$entity_type_slugs" | grep -qx "$resolved"; then
    echo "DRIFT: $f — overlay entity slug '$resolved' (entitySlug ?? moduleKey) is absent from ENTITY_TYPE_SLUGS (morph map, AgDR-0231)"
    fail=1
  fi
done

if [ "$fail" = "1" ]; then
  echo ""
  echo "FAIL: registry↔catalogue / morph-map parity broken (LOCAL-0007 trip-wire c + AgDR-0231)."
  exit 1
fi

echo "OK: every frontend moduleKey ∈ backend catalogue, and every overlay entity slug (entitySlug ?? moduleKey) ∈ ENTITY_TYPE_SLUGS (LOCAL-0007 trip-wire c + AgDR-0231)."
