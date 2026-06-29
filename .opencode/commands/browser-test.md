---
description: Exhaustive E2E testing of the frontend in a real browser via Playwright MCP, with dynamic route discovery — every route, every access role, every critical flow. Creates one GitHub issue per failure via paved-road-issue-from-finding.
agent: build
---

Run the **browser-test** procedure (frontend repo `apps/web`). The skill resolves the frontend target itself at runtime (AgDR-0221) — do not assume a host/port.

Follow the [browser-test skill](../skills/browser-test/SKILL.md) in full. Do not skip steps. Do not invent routes — discover them dynamically per step 1.

Expected behaviour:

1. Emit the route inventory (step 1c) before any test runs.
2. Set up one browser session (step 2) and keep it open for the entire run.
3. Run all applicable cases per route per step 3.
4. Execute all 6 critical flows in order (step 4).
5. Produce the full report (step 5).
6. Create one issue per FAIL via `paved-road-issue-from-finding` (step 6).

Long-running task is expected — rigour over speed. If interrupted, report partial inventory + completed routes/flows.
