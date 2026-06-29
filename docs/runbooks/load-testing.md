---
title: 'Load testing'
description: 'k6 smoke in CI + full load on demand, per AgDR-0143.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0143']
---

# Load testing

Load testing uses **k6** (AgDR-0143): a lightweight smoke test in CI plus a fuller
load profile run on demand. The paved-road smoke script is
`templates/tests/load/smoke.js` (scaffolded into consumers).

## Running

- **CI smoke**: a fast sanity run on the pipeline.
- **Full load (on demand)**: `k6 run <script>` against a staging / perf target —
  never blindly against prod.
- Tie thresholds to the SLOs (see [../sre/capacity-planning.md](../sre/capacity-planning.md)).
- `[verify]` Confirm OLS's load-test script path + the CI smoke step
  (`templates/tests/load/smoke.js` is the spr template source).
