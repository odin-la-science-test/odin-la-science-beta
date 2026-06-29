---
description: Exhaustive line-by-line static audit of every file in the project against the paved-road AgDR corpus + Tier-1 standards + Tier-2 tooling. Long-running, parallel, fresh-context. Creates one GitHub issue per CRITIQUE/MAJEUR finding via paved-road-issue-from-finding.
agent: build
subtask: true
---

Run the **full-audit** procedure on the repos `apps/api apps/web`.

Follow the [full-audit skill](../skills/full-audit/SKILL.md) in full. Do not skip any file, any directory, any tier of the grid.

Expected behaviour:

1. Build the full verification grid (step 1) — emit it before reading any project file.
2. Enumerate every tracked file across `apps/api apps/web` (step 2).
3. Spawn parallel `explore` subagents per directory (step 3, AgDR-0167 pattern #1).
4. Consolidate, dedupe, severity-sort (step 4).
5. Create issues via `paved-road-issue-from-finding` (step 5).
6. Emit final report (step 6).

`subtask: true` is set — this command runs in a fresh subagent context (AgDR-0167 pattern #3) so the long file-read pass does not pollute the orchestrator context. Rigour over speed.
