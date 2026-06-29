---
description: Exhaustive direct HTTP testing of the backend with dynamic endpoint discovery — every endpoint, every auth/role/throttle case, no skips. Creates one GitHub issue per failure via paved-road-issue-from-finding.
agent: build
---

Run the **api-test** procedure (backend repo `apps/api`). The skill resolves the backend target itself at runtime (AgDR-0221) — do not assume a host/port.

Follow the [api-test skill](../skills/api-test/SKILL.md) in full. Do not skip steps. Do not invent endpoints — discover them dynamically per step 1.

Expected behaviour:

1. Emit the endpoint inventory (step 1b) before any test runs.
2. Run all applicable cases per endpoint per step 3.
3. Parallelise per functional domain via Task tool (step 4, AgDR-0167 pattern #1).
4. Produce the full report (step 5).
5. Create one issue per FAIL via `paved-road-issue-from-finding` (step 6).

Long-running task is expected — rigour over speed. If interrupted, report partial inventory + completed cases.
