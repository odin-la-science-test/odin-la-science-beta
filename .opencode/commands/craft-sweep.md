---
description: Whole-repo craft-quality sweep against the sourced AgDR-0154 rubric — duplication, hardcoded values, dead code, complexity (mechanical → gate) + wrong/premature abstraction, coupling, SOLID drift (judgment → advise-only, never auto-fixed). Sister of /full-audit with the craft rubric instead of the AgDR corpus. Creates one issue per finding via paved-road-issue-from-finding.
agent: build
subtask: true
---

Run the **craft-sweep** procedure on the repos `{{REPOS}}`.

Follow the [craft-sweep skill](../skills/craft-sweep/SKILL.md) in full. Criteria come from the AgDR-0154 rubric fragment, never a hardcoded list — read them at runtime.

Expected behaviour:

1. Discover the craft criteria from the 0154 rubric fragment (step 1) — stop and report if the fragment is absent.
2. Enumerate every tracked source file across `{{REPOS}}` (step 2).
3. Spawn parallel `explore` subagents per directory (step 3, AgDR-0167 pattern #1).
4. Apply the oracle per (file, criterion): the pinned mechanical detector where one exists, an LLM grounder citing the catalogue principle where it does not — the LLM advises, never adjudicates (step 3).
5. AgDR cross-check: suppress any finding inside an already-accepted tradeoff (step 4, AgDR-0182).
6. Create issues via `paved-road-issue-from-finding` — mechanical as gate/bug, judgment labelled `advisory`/`craft` (step 5).
7. Emit the final coverage report.

Boundary: mechanical criteria gate and may compose into `/autofix`; judgment criteria are **detect + advise only** and never enter the autofix fix-loop (auto-collapsing duplication manufactures the wrong abstraction — Sandi Metz / AHA).

`subtask: true` is set — this command runs in a fresh subagent context (AgDR-0167 pattern #3) so the long whole-repo read pass does not pollute the orchestrator context.
