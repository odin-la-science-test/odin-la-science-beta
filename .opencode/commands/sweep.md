---
description: Active project housekeeping — open PRs, stale branches, orphan worktrees, open issues, red CI, infra resources, quality gates, runtime errors. Resolves what it finds on staging, loops until the discovery comes back empty. Includes issues created by /api-test, /browser-test, /full-audit, /autofix.
agent: build
---

Run the **sweep** procedure across repos `apps/api apps/web`.

Follow the [sweep skill](../skills/sweep/SKILL.md) in full.

Expected behaviour:

1. Parallel discovery across source-control, CI, infra + every row of the generated `docs/sre/operational-surfaces.md` inventory (phase 1, AgDR-0167 pattern #1; surfaces per AgDR-0215). Forge ops use `tea`/Forgejo (AgDR-0214), not `gh`.
2. Process every finding on `staging` (phase 2) — never act autonomously on main.
3. Loop phase 1 until discovery comes back empty (phase 3 done criterion).

Long-running. Critical-path actions (auth, infra, secrets rotation) require PO gate — do not bypass.
