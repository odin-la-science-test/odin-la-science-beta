---
description: Live UX-maturity sweep of the frontend via Playwright MCP against the sourced AgDR-0226 rubric — missing loading/empty/error states, no action feedback, perceived latency over Nielsen's 1s budget, input loss on error, raw errors surfaced, broken links (mechanical → gate) + hostile error copy, unhelpful empty states, weak safeguards, inconsistency, weak trust cues, hidden B2B pricing (judgment → advise-only). Sister of /browser-test on the same live surface, but a maturity oracle instead of a correctness oracle. Creates one issue per finding via paved-road-issue-from-finding.
agent: build
subtask: true
---

Run the **ux-sweep** procedure. The skill resolves the frontend target itself at runtime (AgDR-0221) — do not assume a host/port.

Follow the [ux-sweep skill](../skills/ux-sweep/SKILL.md) in full. Criteria come from the AgDR-0226 UX-maturity rubric fragment, never a hardcoded list — read them at runtime. Do not invent routes — discover them dynamically as `/browser-test` does.

Expected behaviour:

1. Discover the maturity criteria from the 0226 rubric fragment (step 1) — stop and report if the fragment is absent.
2. Enumerate routes (reusing the `/browser-test` discovery invariant) and open one Playwright session, kept open for the entire run (step 2).
3. Drive the live UI and apply the oracle per (route, criterion): the deterministic Playwright probe where the criterion has one, an LLM grounder citing the NN/g/Stanford principle where it does not — the LLM advises, never adjudicates (step 3).
4. Frontier gate + AgDR cross-check: defer `/browser-test`-owned defects (render/overlay/clipping/i18n) and suppress any finding inside an already-accepted tradeoff (step 4, AgDR-0182).
5. Create issues via `paved-road-issue-from-finding` — mechanical as gate/`bug`, judgment labelled `advisory`/`ux` (step 5).
6. Emit the final coverage report.

Boundary: `ux-sweep` fires **only where `/browser-test` would pass** — it answers "is it pro-grade?", never "is it broken?". Mechanical criteria gate; judgment criteria are **detect + advise only** and never enter the autofix fix-loop.

`subtask: true` is set — this command runs in a fresh subagent context (AgDR-0167 pattern #3) so the long live-sweep pass does not pollute the orchestrator context. Long-running task is expected — rigour over speed. If interrupted, report partial route inventory + completed routes.
