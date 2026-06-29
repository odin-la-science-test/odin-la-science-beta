---
id: AgDR-0168
timestamp: 2026-05-13T21:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
revised_date: 2026-06-20
revised_reason: "The 2026-05-28 revision dropped autonomous restart entirely after Phase B proved the `spr run` stdout-sentinel wrapper structurally inoperative on VPS-detached sessions and the candidate `Stop`-hook fallback (transcript JSONL parse + kill PPID + systemd Restart=always) too brittle to ship. This revision RE-ADDS autonomous continuity for the narrow case of measurable-end agent loops (e.g. `/sweep`, `/autofix`) via a DIFFERENT primitive that avoids every brittleness 0168 cited: a `Stop` hook that returns `{\"decision\":\"block\"}` to force-continue the SAME context — no process killed, no transcript parsed, no PPID resolved, no Restart=always. It is opt-in and inert by default (fires only when a `.agent-session/autonomous.flag` sentinel exists), self-gates on a deterministic forge-API done-oracle, and never auto-approves the PO gates (merge-to-main, /decide R44, governance edits, prod/destructive). The manual `.agent-session/` + `/handoff` file pattern is UNCHANGED and remains the default tier; the autonomous loop COMPLEMENTS it for the unattended-backlog-drain case only. Trip-wire from the prior revision (re-introduce autonomy when a non-brittle primitive appears) is hereby satisfied by the `Stop`-block force-continue."
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/long-running-agent-session-continuity.md
---

# Long-running agent session continuity: manual `.agent-session/` + `/handoff`, plus autonomous within-context continuity for measurable-end loops

> In the context of long-running agents where stdout-restart wrappers are brittle on VPS-detached sessions but some loops have a deterministic end, I decided two complementary tiers — manual `.agent-session/` + `/handoff` for context-fill, and a `Stop`-block force-continue for measurable-end loops — accepting one sentinel flag and a forge-API done-oracle.

## Context

- This AgDR closes the original user-stated problem of *"how do we manage context fill"* surfaced after Phase I.F.5's ten-AgDR cluster, and now additionally the problem *"how does an unattended backlog-drain loop survive turn boundaries without the operator at the keyboard"*.
- **The load-bearing piece for the manual tier is the file pattern, not restart automation.** Anthropic's verbatim ([effective-harnesses-for-long-running-agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)) recommends *"ask the model to commit its progress to git with descriptive commit messages and to write summaries of its progress in a progress file"* — `templates/.agent-session/features.json` + `state.md` map directly. **Unchanged across both prior revisions and this one.**
- **The 2026-05-28 revision rejected autonomy because its mechanism was brittle, NOT because autonomy itself was wrong.** That revision dropped the `spr run` stdout-sentinel wrapper (structurally inoperative on VPS-detached agents — output is relay-routed through the remote-pilot API per [AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md) revised, not on local stdout) and the candidate `Stop`-hook + `kill -TERM` PPID + systemd `Restart=always` fallback (too brittle: transcript JSON shape, `jq` on volatile transcript, PPID resolution, restart semantics). It left the explicit trip-wire: *re-introduce autonomous restart when a non-brittle primitive appears.* **That condition is now met.**
- **A `Stop` hook that returns `{"decision":"block"}` force-continues the SAME context.** Per [code.claude.com/docs/en/hooks](https://code.claude.com/docs/en/hooks), a blocking `Stop` hook re-prompts the agent to keep going in the existing session — **no process is killed, no transcript is parsed, no PPID is resolved, no systemd restart fires.** Every one of the three brittleness sources the 2026-05-28 revision cited is eliminated: the loop is in-context, and the only stdin field consumed is the documented `stop_hook_active` boolean — not the volatile transcript JSONL the rejected fallback grepped.
- **Autonomy is now bounded to *measurable-end loops* only.** A measurable-end loop is an agent task whose completion is a deterministic, machine-readable predicate (not LLM judgment) — e.g. `/sweep` (open non-`deferred` forge issues == 0 AND no red CI) and `/autofix` (same surface, driven to zero). For these, "keep going until the predicate is true" is safe to automate; for open-ended interactive work it is not, which is why the loop is opt-in and inert by default.
- **Opt-in via a sentinel file, inert by default.** The committed hook self-gates: it `exit 0`s (allows the stop) on its first branch unless `.agent-session/autonomous.flag` exists. Normal interactive sessions — and every prior use of the manual tier — are byte-for-byte unaffected. The flag is a *file* (not an env var) because a `Stop`-block re-prompt spawns a fresh hook subprocess each turn; only on-disk state in `.agent-session/` both persists across the turn boundary and survives a mid-loop `/clear`.
- [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 *prioritise mechanical*: the done-oracle is two integer comparisons against the forge REST API (the same substrate `/sweep` already uses per [AgDR-0214](AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md)), debounced over two consecutive checks — a purely mechanical gate, no LLM judgment in the stop decision.
- The neutral six-angle research synthesis from the original decision remains valid as background; this revision re-promotes its autonomy conclusion **for the measurable-end subset only**, on the strength of a primitive that did not exist when Phase B falsified the wrapper.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **(F-revised, chosen) Manual `.agent-session/` + `/handoff` (default) PLUS a `Stop`-block force-continue for measurable-end loops, gated by a `.agent-session/autonomous.flag` sentinel + deterministic forge done-oracle** | Autonomy WITHOUT any rejected brittleness — no transcript parse, no PID kill, no `Restart=always` ; in-context same-process loop ; opt-in + inert by default so interactive + manual-tier behaviour is unchanged ; done-oracle is deterministic (forge API, debounced) ; PO gates preserved via a PreToolUse no-list ; generic over `/sweep` + `/autofix` and any future measurable-end loop | Adds two committed-but-inert hook scripts + one sentinel flag ; autonomy scoped to loops with a machine-checkable end (open-ended work still manual) ; `jq` must be on PATH (degrades to "allow stop" if absent) |
| (A) Manual `.agent-session/` + `/handoff` + user `/clear`+"continue" ONLY (the 2026-05-28 pick) | Simplest ; zero autonomy surface | Leaves unattended backlog-drain loops (`/sweep`, `/autofix`) stalling at every turn boundary with nobody at the keyboard — the operator must re-prompt each turn (unchanged as the default tier; this revision ADDS the autonomous tier beside it, it does not remove this) |
| (C-original) `.agent-session/` files + `spr run` wrapper + auto-restart on stdout sentinel | Aligned with autonomy framing of the 2026-05 research synthesis | **Structurally inoperative** under VPS-detached agents — output is relay-routed through the remote-pilot API, not the local stdout the wrapper monitored (rejected 2026-05-28, unchanged) |
| (G) CC `Stop`-hook reading transcript JSONL + `kill -TERM` PPID + systemd `Restart=always` | Would also continue an autonomous run | **Too brittle to ship** — transcript JSON shape, `jq` on volatile transcript, PPID resolution, `Restart=always`/`systemctl --user stop` interaction (rejected 2026-05-28). The chosen F-revised uses the `Stop`-*block* primitive instead, which needs none of these |
| (E) Custom UI client over the CC SDK / `opencode serve` API to auto-inject `/clear`+"continue" | Cleaner than process-kill | Second daemon ; CC-side blocked (no documented external session-injection API) → asymmetric parity ; ROI poor (unchanged from original) |

## Decision — two complementary continuity tiers

Adopted because the Y-statement above identifies two distinct problems with two different correct answers: context-fill on open-ended work is handled by the **manual tier** (unchanged), and turn-boundary survival for a *measurable-end loop* is handled by a **`Stop`-block force-continue** — and because the prior revision's own trip-wire is now satisfied by a primitive (`{"decision":"block"}` same-context continue) that avoids every brittleness it cited. The autonomous tier is the boring 2026 path: it reuses the existing `.agent-session/` directory, the existing forge REST substrate, and the existing `spr mirror-agents` hook-generation pipeline — no new dependency, no new daemon, no process management.

### A. File convention (unchanged from original)

[`templates/.agent-session/features.json`](../../templates/.agent-session/features.json) — Anthropic-pattern machine-parseable task list (`status` ∈ todo / in_progress / blocked / done ; one entry per concrete sub-task).

[`templates/.agent-session/state.md`](../../templates/.agent-session/state.md) — prose state with prescribed sections (Done / Decisions with AgDR links / Critical files / Next / Blockers).

### B. Behavioural rule — bullet 7 of `## Behavioural guardrails` in `templates/AGENTS.md` (unchanged from the 2026-05-28 revision)

> **7. Persist session state for continuity.** At session start, read `.agent-session/features.json` + `.agent-session/state.md` + `git log -10` + run the project's verification suite. At logical task completion OR when sensing context fill, invoke `/handoff` (distil both files, commit, push notification) and end the turn instructing the user to type `/clear` then `continue` to resume in a fresh context.

The manual tier is the default. The autonomous tier (§F) is opt-in and never changes this bullet's behaviour for interactive work.

### C. `/handoff` slash command (unchanged from the 2026-05-28 revision)

Shipped in `templates/.opencode/commands/handoff.md` ; mirrored to `templates/.claude/commands/handoff.md` by `spr mirror-agents` ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) revised). Body: distil `.agent-session/` files (no transcript dump), `git commit`, POST ntfy push ([AgDR-0170](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md)), then end the turn with the `/clear`-then-`continue` instruction.

### D. Tier-4 runbook (refreshed)

[`fragments/runbooks/long-running-agent-session-continuity.md`](../../fragments/runbooks/long-running-agent-session-continuity.md) gains a section documenting the autonomous tier: how to arm/disarm the sentinel, the done-oracle semantics, the `max_iter`/stuck circuit breaker, and the manual kill-switch (`rm .agent-session/autonomous.flag`). The manual-tier sections (5 degradation symptoms, `state.md` discipline, when NOT to handoff) are retained.

### E. `spr run` wrapper — REMOVED (unchanged from the 2026-05-28 revision)

`src/commands/run.ts` was removed in the Phase B commit batch (sensa-paved-road 3212f23). Recoverable via git history. **This revision does NOT reintroduce it** — the autonomous tier needs no wrapper, no process management, and no stdout channel.

### F. Autonomous within-context continuity for measurable-end loops (new)

Two committed-but-inert hook scripts, generated by `spr mirror-agents` next to the existing `ntfy-*.sh` hooks, both `exit 0` on their first line when `.agent-session/autonomous.flag` is absent:

1. **`autonomous-continue.sh` (`Stop` hook).** Reads the sentinel flag; if armed, queries the forge REST API and either (a) **allows the stop** (and pushes ntfy `done`) when the **done-oracle** holds — open issues carrying no PO-owned label (`deferred` / `needs-po-review`, per the paved-road-issue-from-finding taxonomy + AgDR-0222 routing) `== 0` AND no red CI — *stable across two consecutive `Stop` checks* (debounce against a read landing mid-CI/mid-issue-creation); (b) **allows the stop** (and pushes ntfy `stuck`) when `stop_hook_active` shows an already-forced chain with no strict decrease in the open-issue count, or when the `max_iter` circuit breaker (default 40) is hit; or (c) returns `{"decision":"block"}` to **force-continue the same context** on the next non-`deferred` issue. Progress state (`iter`, `last_open_count`, `stable_done_checks`) lives in the flag file so "since the last turn" is computable across the boundary. The only stdin field consumed is the documented `stop_hook_active` boolean.

2. **`autonomous-autoapprove.sh` (`PreToolUse` hook).** When armed, silences *routine* permission prompts so the unattended loop does not stall — but **never** auto-approves a re-encoded PO/G-gate, which is emitted as nothing so the action falls through to the settings verdict (`ask`/`deny`, which always wins over a hook `allow`). The preserved-gate no-list mirrors the `opencode.json` deny/`ask` set: **merge/push to `main`**, `git push --force`/`-f`/`--no-verify`, `rm -rf` / `sudo` / `chmod 777` / `shutdown` / `reboot`, **prod-`ssh` mutations** (`rm`/`DROP`/`TRUNCATE`/`docker system prune`/`shutdown`/`reboot`), `curl|sh` / `curl -X DELETE` / `npm`/`pnpm publish` / `kubectl delete`, and edits to `.git/**`, `**/.env*`, `opencode.json`, `AGENTS.md`, `docs/agdr/**`. The /decide R44 PO-validation gate is unaffected (it is a conformance-hook gate at commit time, not a tool prompt).

**Sentinel flag** — `.agent-session/autonomous.flag` (JSON: `{armed, command, iter, max_iter, last_open_count, stable_done_checks, armed_at}`). Owned by the loop skills: `/sweep` and `/autofix` arm it on an unattended-run entry (Phase 0) and disarm it on the done criterion (Phase 3); the `Stop` hook also self-disarms on done / `max_iter` / stuck (belt-and-suspenders). Never committed — added to `.gitignore`.

**Generic framing.** `/sweep` and `/autofix` are the two *instances* shipped today; the mechanism keys on the abstract property "measurable-end loop" (a deterministic machine-checkable completion predicate), so any future loop satisfying that property arms the same flag and reuses the same two hooks with no new code.

## Lifecycle

Unchanged from the 2026-05-28 revision (Convention β — overwrite + commit per task, audit via git log) **except** a new "Autonomous loop, between turns" row:

| Phase | Trigger | File behaviour |
|---|---|---|
| **In-task, between sessions** | `/handoff` invoked (agent autonomously on context-fill, OR the user) | Files updated incrementally + committed on the feature branch ; user types `/clear` + "continue" to resume ; the new turn re-reads `.agent-session/` per bullet 7. |
| **Autonomous loop, between turns** | A measurable-end loop (`/sweep`, `/autofix`) armed `.agent-session/autonomous.flag` for an unattended run | The `Stop` hook force-continues the same context each turn until the done-oracle holds (then disarms + pushes `done`) or the circuit breaker trips (then disarms + pushes `stuck`). The operator can abort anytime with `rm .agent-session/autonomous.flag`. |
| **End of task** | All `features.json` tasks `done` AND user merges feature branch to main | Files reflect the final state. Git log on the feature branch is the audit trail. |
| **New task starts** | User on fresh branch (via `just work <slug>` per [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md) revised) | Agent overwrites `features.json` and `state.md` with the new task scope, commits `feat(session): start <task>`. |
| **Multi-task parallel** | User runs `just work <slug>` per [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md) revised in N SSH triggers — each invocation spawns a fresh systemd-user service + worktree | Each worktree carries its own `.agent-session/` (incl. its own optional flag) on its own branch. No coordination across worktrees. |

## Consequences

- **Unattended measurable-end loops survive turn boundaries end-to-end without any rejected brittleness**: the `Stop`-block force-continues the same context, the forge done-oracle decides when to stop, ntfy pushes `done`/`stuck` to the operator's phone (AgDR-0170 surface).
- **The manual tier is untouched.** Interactive sessions and the `/handoff` → `/clear` → "continue" flow behave exactly as under the 2026-05-28 revision; the two new hooks are inert when the flag file is absent.
- **PO gates remain hard.** Merge-to-`main`, /decide R44 validation, governance edits (`opencode.json`/`AGENTS.md`/`docs/agdr`), and prod/destructive actions are never auto-approved; they fall through to the `opencode.json`/`settings.json` `deny`/`ask` verdict, which always beats a hook `allow`. The G-gate no-list is *derived from* that existing deny/`ask` set via the `spr mirror-agents` pipeline, so the two stay in lockstep.
- **The autonomy cost is two committed-but-inert scripts + one transient flag file + a `jq`-on-PATH assumption** (degrades to "allow stop" if `jq` is missing — a missing dependency can never break a turn).
- **No process is killed, no transcript is parsed, no `Restart=always` is configured** — the three brittleness sources the 2026-05-28 revision rejected are eliminated, satisfying that revision's own trip-wire.
- **Symmetric where it can be.** The `Stop`-block primitive is CC-native (CC has the documented blocking-`Stop` semantics); OpenCode parity for the autonomous tier is an out-of-scope future plugin branch — the manual tier stays fully symmetric across both agents.

### Trip wires

- **Add an OpenCode autonomous-tier plugin branch** if OpenCode formalises a documented same-session force-continue primitive (e.g. via the serve API / [feature request #21075](https://github.com/anomalyco/opencode/issues/21075) preCompact/sessionEnd hooks), restoring full cross-agent symmetry for measurable-end loops.
- **Reconsider the done-oracle substrate** if the forge REST shape (`/repos/{org}/{repo}/issues`, `/actions/tasks`) changes incompatibly, or if a measurable-end loop emerges whose completion predicate is NOT expressible as a forge-API integer comparison (it would need its own oracle, or must stay on the manual tier).
- **Lower `max_iter` or tighten the stuck-detection debounce** if measured autonomous runs show pathological non-convergence (loop spending iterations without strictly decreasing the open-issue count).
- **Re-confirm the G-gate no-list against `opencode.json`** if new `deny`/`ask` rules are added there — the no-list must stay a strict mirror so no newly-gated destructive action is silently auto-approved under autonomy.
- **Add ntfy push priority bump** if measured autonomous-loop handoff/stuck frequency signals saturation (operator-visibility gain, unchanged motivation from prior revision).

### Token budget

McKinley innovation tokens spent: **0**. The done-oracle reuses the existing forge REST substrate (`/sweep`), the hooks reuse the existing `spr mirror-agents` generation pipeline next to `ntfy-*.sh`, the state lives in the existing `.agent-session/` directory, and the `Stop`-block force-continue is a documented Claude Code hook primitive. No new dependency.

## Baseline & Deviations

**Baseline:** [Anthropic — Effective harnesses for long-running agents (2025-11-26)](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) + [Anthropic — Effective context engineering for AI agents (2025-09-29)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) + [Claude Code hooks doc](https://code.claude.com/docs/en/hooks) — **Accessed:** 2026-06-20
**Archived:** https://web.archive.org/web/20260515100857/https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
**SourceTier:** vendor-blog
**Alignment:** Partial — Anthropic harness file pattern adopted verbatim for the manual tier ; the autonomous tier implements "agent persists and resumes its own progress" via a documented `Stop`-block force-continue rather than the wrapper-restart the baseline leaves unspecified, bounded to measurable-end loops with a deterministic done-oracle.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| File pattern | "commit progress to git ... write summaries in a progress file" | `templates/.agent-session/features.json` + `state.md`, committed | Anthropic verbatim ; unchanged across all 0168 revisions |
| Autonomous continuation | "wrapper-agnostic" (silent on detail) | **`Stop`-hook `{"decision":"block"}` force-continue, in the same context** | The blocking-`Stop` primitive needs no transcript parse, no PID kill, no `Restart=always` — it avoids every brittleness the 2026-05-28 revision cited, satisfying that revision's trip-wire to re-introduce autonomy when a non-brittle primitive appears |
| Scope of autonomy | (silent) | **Measurable-end loops only** (deterministic machine-checkable done predicate; `/sweep`, `/autofix`) | Open-ended interactive work has no safe automatic stop predicate ; the loop is opt-in via `.agent-session/autonomous.flag` and inert by default |
| Stop predicate | (silent) | **Forge-API done-oracle: 0 open issues carrying a PO-owned label (`deferred` / `needs-po-review`) AND no red CI, stable across 2 checks** | Deterministic, debounced, no LLM judgment in the stop decision (AgDR-0159 _prioritise mechanical_) ; the PO-owned set is owned by the paved-road-issue-from-finding taxonomy ; reuses the `/sweep` forge REST substrate (AgDR-0214) |
| Notification on completion | (silent — restart was meant to be transparent) | **AgDR-0170 ntfy push fires `done`/`stuck`** | Makes the autonomous loop's terminal state observable on the operator's phone |

## Artifacts

- This AgDR (rewritten in-place 2026-06-20 per AgDR-0159 build-phase convention)
- [templates/.agent-session/features.json](../../templates/.agent-session/features.json) — Tier-4 verification artefact (manual tier)
- [templates/.agent-session/state.md](../../templates/.agent-session/state.md) — Tier-4 verification artefact (manual tier)
- [templates/.opencode/commands/handoff.md](../../templates/.opencode/commands/handoff.md) — `/handoff` slash command body (mirrored to `.claude/commands/handoff.md` by spr mirror-agents per AgDR-0157 revised)
- [fragments/runbooks/long-running-agent-session-continuity.md](../../fragments/runbooks/long-running-agent-session-continuity.md) — Tier-4 runbook (refreshed with the autonomous-tier section)
- [templates/AGENTS.md](../../templates/AGENTS.md) — bullet 7 of `## Behavioural guardrails` (unchanged)
- `.claude/hooks/autonomous-continue.sh` — `Stop`-block force-continue hook (generated by spr mirror-agents; inert unless `.agent-session/autonomous.flag` exists)
- `.claude/hooks/autonomous-autoapprove.sh` — `PreToolUse` routine-prompt silencer that preserves the PO/G-gates (generated by spr mirror-agents; inert unless armed)
- `templates/.opencode/skills/sweep/SKILL.md` + `templates/.opencode/skills/autofix/SKILL.md` — Phase-0 arm / Phase-3 disarm of the sentinel + `deferred`-label exclusion (mirrored to `.claude/skills/*`)
- **REMOVED**: `src/commands/run.ts` (the `spr run` wrapper — recoverable via git history; not reintroduced)
- Anthropic — *Effective harnesses for long-running agents* (2025-11-26): <https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents>
- Anthropic — *Effective context engineering for AI agents* (2025-09-29): <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- Claude Code Remote Control: <https://code.claude.com/docs/en/remote-control>
- Claude Code hooks: <https://code.claude.com/docs/en/hooks>
- LongMemEval ICLR 2025 (30% accuracy drop, retained as the original motivation): <https://arxiv.org/abs/2410.10813>
- Factory.ai — Evaluating compression: <https://factory.ai/news/evaluating-compression>
- MAST — Cemri et al., 2503.13657: <https://arxiv.org/abs/2503.13657>
- Google SRE — Being on call: <https://sre.google/sre-book/being-on-call/>
- Devin 2.0 async handoffs: <https://cognition.ai/blog/devin-2>
- Factory.ai Missions (24h+ unsupervised): <https://factory.ai/news/missions>
- OpenHands context condensation: <https://openhands.dev/blog/openhands-context-condensensation-for-more-efficient-ai-agents>
- Cline Memory Bank precedent: <https://docs.cline.bot/features/memory-bank>
- OpenCode plugin events / experimental session hooks: <https://opencode.ai/docs/plugins/>
- OpenCode feature request #21075 (preCompact/sessionEnd hooks, the OpenCode-parity trip-wire target): <https://github.com/anomalyco/opencode/issues/21075>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md), [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md), [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md), [AgDR-0170](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md), [AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md), [AgDR-0214](AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md), [AgDR-0010](AgDR-0010-scripting-language-by-context.md).
