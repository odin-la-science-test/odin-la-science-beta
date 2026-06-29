---
id: AgDR-0169
timestamp: 2026-05-13T22:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
revised_date: 2026-05-28
revised_reason: "Original 2026-05-13 design had the local terminal own the agent process foreground (1 chat = 1 terminal). Phase B (2026-05-28) demonstrated this only works when the agent runs locally (opencode TUI on desktop); for VPS-detached use — the actual production case under AgDR-0171 revised — the SSH terminal that triggers `just work` returns immediately and the systemd-user template owns the agent server process. Ownership model flipped; semantics (1 session = 1 worktree, mechanical) preserved."
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/justfile
    sha256: e762251a789319a3caa0365fccf315ed98e0c5b058af915f79ec75c05138b9a5
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-parallel-agent-isolation.ts
---

# Per-session worktree isolation via `just work` + systemd-user template (1 session = 1 worktree, mechanical)

> In the context of VPS-detached multi-agent sessions where local terminals trigger but cannot hold the agent process, I decided `just work` + per-session systemd-user template, to achieve PC-off-survival + agent-agnostic dispatch, accepting one unit file per project.

## Context

- The user-stated UX model is *"j'ouvre opencode et les worktrees sont gérés tout seul"*. The minimum-friction realisation remains: **replace the act of typing `opencode` with typing `just work`** — same keystrokes, every session automatically isolated.
- [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 *prioritise mechanical enforcement* is unchanged: a recipe is deterministic + CI-verifiable, an AGENTS.md prose bullet is probabilistic. No prose bullet added by this AgDR.
- **Phase B (2026-05-28) revised the process-ownership model**. The original 2026-05-13 design ended the recipe with a foreground `opencode` call (local TUI). That works when the agent runs on the developer's PC, but [AgDR-0157 revised](AgDR-0157-opencode-as-primary-ai-coding-agent.md) introduced Claude Code as a first-class peer and [AgDR-0171 revised](AgDR-0171-opencode-serve-remote-piloting-runbook.md) made VPS-detached the actual production case for both agents. In VPS-detached use, a foreground recipe blocks the SSH terminal that triggered it: closing the terminal (or the PC sleeping) kills the agent, defeating the "agent runs on always-on VPS" guarantee. The flip — systemd-user template owns the process, terminal returns immediately — is the mechanical fix.
- **systemd-user templated services** ([freedesktop.org/software/systemd/man/systemd.service](https://www.freedesktop.org/software/systemd/man/systemd.service.html), [linger](https://www.freedesktop.org/software/systemd/man/loginctl.html#enable-linger%20USER%E2%80%A6)) are the tier-1 OS-native primitive for "per-instance detached user service": `systemctl --user start spr-session@<slug>.service` spawns one detached instance per slug, identified by `%i` in `WorkingDirectory` and `ExecStart`. `loginctl enable-linger` keeps user services running after SSH disconnect. No new dependency.
- **pnpm first-party endorsement** is unchanged. The page [`pnpm.io/next/git-worktrees`](https://pnpm.io/next/git-worktrees) still documents `git worktree` + CAS hard-linking as the recommended AI-agent pattern verbatim *("With AI coding agents, worktrees go from convenient to essential")*.
- **Husky worktree caveat** (issues [#202](https://github.com/typicode/husky/issues/202), [#580](https://github.com/typicode/husky/issues/580)): in Phase B we verified that `pnpm install`'s `prepare` script (`"prepare": "is-ci || husky"` in the consumer `package.json`) re-runs husky in the new worktree automatically — the original recipe's explicit `pnpm husky` line was redundant and is dropped.
- **2026 orchestrator graveyard** (Crystal, vibe-kanban sunsetting, Conductor, Claude Squad, container-use stale, CCManager below tier-1-bar) is unchanged — composition over net-new orchestrator dependency still stands.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| (C-original) `just work` foreground-blocking + 1 terminal owns 1 OpenCode TUI | Local desktop OpenCode TUI works ; visible "which terminal = which session" mapping | **Breaks under VPS-detached**: SSH terminal blocked = PC sleep kills agent ; doesn't dispatch on agent (CC has no local TUI) ; was the original 2026-05-13 pick |
| **(C-revised, chosen) `just work` SSH-dispatches → systemd-user `spr-session@<slug>.service` detached, dispatches on `$AI_AGENT`** | PC-off-survival ; terminal returns immediately ; same recipe drives opencode AND CC (one `case` on `$AI_AGENT` in the unit's `ExecStart`) ; 1 session = 1 worktree = 1 systemd instance, mechanical | One systemd unit template file per project (~20 lines, one-time) ; requires `loginctl enable-linger` on the VPS user (one-time setup) |
| (B) `just agent-spawn` recipe + AGENTS.md prose bullet | Closer to "agent handles parallelism" ideal | Violates AgDR-0159 rule 9 (prose where mechanism exists) ; probabilistic |
| (A) Pin CCManager (or any TUI orchestrator) | Multi-pane TUI out of the box | Original 2026-05-13 reasons unchanged: below tier-1 boring-bar ; category churn ; ships a layer between user and agent binary |
| (D) Containerised-per-task (Dagger / devcontainer-per-task) | Max filesystem + network isolation | `container-use` stale 9 months ; cold start cost ; no tier-1 source prescribes |

## Decision — concrete components

Adopted because the Y-statement above identifies that detaching the agent process from the triggering terminal is the only way to (i) survive PC sleep / SSH disconnect under AgDR-0171's VPS-detached model and (ii) cleanly dispatch on `$AI_AGENT` (opencode and CC have different binaries and flags), while preserving the original "1 session = 1 worktree, mechanical" semantics and satisfying AgDR-0159 rule 9.

### A. `just work` recipe — `templates/monorepo-base/justfile`

The recipe SSH-dispatches transparently to the VPS when invoked off-box (the consumer exports `SPR_VPS=user@host` once per workstation; `SPR_HOST_ROLE=vps` is set in the VPS user's `~/.profile` to mark the destination side). On the VPS, the recipe handles 4 worktree states (registered+present / dir-present-orphan / branch-orphan / fresh), runs `pnpm install --prefer-frozen-lockfile` (idempotent: pnpm verifies the lockfile in ~1 s when node_modules is current; husky re-wires via the `prepare` script), and `systemctl --user start spr-session@<slug>.service`. Returns immediately.

The systemd template ships in `templates/monorepo-base/deploy/systemd/spr-session@.service`. Its `ExecStart` is a one-line `case` on `$AI_AGENT`:

```ini
[Unit]
Description=SPR session %i (agent on VPS, controlled remotely)

[Service]
Type=simple
WorkingDirectory=%h/<repo>-%i
EnvironmentFile=%h/spr-pilot.env
ExecStart=/bin/bash -c 'case "${AI_AGENT}" in \
  opencode) exec opencode serve --port 4096 --hostname 127.0.0.1 ;; \
  claude-code) exec claude remote-control --spawn=session --name="%i" ;; \
esac'
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
```

Companion recipes:

- `just sessions` — interactive picker (bash `read`, no extra dep): table of active services + actions `[N] resume / [n]ew / [s N] stop / [r N] remove / [q]uit`.
- `just work-stop <slug>` — `systemctl --user stop` + `reset-failed` (preserves the worktree; the same `just work <slug>` resumes it).
- `just work-remove <slug>` — stop + `git worktree remove` + `git branch -d` (destructive ; called after merge).

### B. AGENTS.md — no bullet added (unchanged)

Per the original 2026-05-13 stance: the recipe is the mechanism. AGENTS.md bullet count unchanged.

### C. Tier-2 fitness function — `scripts/fitness/run-parallel-agent-isolation.ts`

Updated assertion set:

- `templates/monorepo-base/justfile` contains the `work` / `sessions` / `work-stop` / `work-remove` recipes.
- `work` recipe ends with `systemctl --user start spr-session@<slug>.service` (not `opencode` directly).
- `templates/monorepo-base/deploy/systemd/spr-session@.service` exists and contains an `ExecStart` that dispatches on `$AI_AGENT`.

AGENTS.md is intentionally NOT checked (no bullet to assert).

### D. Cross-AgDR updates

- [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) revised: dual-primary OpenCode / Claude Code via `$AI_AGENT`. This AgDR's dispatch reads that env-var.
- [AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md) revised: remote piloting is the consequence of `just work` (no separate `pilot-start` recipe).

## Consequences

- **Terminal triggers, systemd-user owns**. The SSH session that runs `just work <slug>` returns immediately; the agent server lives in `spr-session@<slug>.service`, surviving SSH disconnect and PC shutdown. The "which terminal = which worktree" visibility is replaced by `just sessions` (and `systemctl --user list-units 'spr-session@*'`).
- **1 session = 1 worktree, mechanical** — preserved. N parallel sessions = N service instances = N worktrees, no coordination.
- **Same recipe drives both agents** — `case $AI_AGENT` in the systemd `ExecStart` is the only agent-specific surface in this layer.
- **No paved-road multi-pane TUI** — unchanged. CCManager etc. remain personal-opt-in, not paved-road-pinned.
- **One-time VPS setup**: `sudo loginctl enable-linger <user>`. Documented in the `spr init` post-step output.

### Trip wires

- **Reopen toward multi-pane orchestrator** if (i) one reaches >10k★ + multi-maintainer governance, (ii) ThoughtWorks Radar Adopt-class, (iii) verified compat with both opencode and CC, AND (iv) the team documents recurring multi-dev frictions with `just sessions` picker.
- **Reopen toward containerised-per-task** if `dagger/container-use` ships a 2026 release with documented OpenCode AND CC integration OR a tier-1 source prescribes container-per-task.
- **Reopen toward local-foreground recipe** if both Anthropic and OpenCode publicly support headless agent processes that survive SSH disconnect natively (without systemd) and the consumer profile no longer values PC-off-survival.

### Token budget

McKinley innovation tokens spent: **0**. systemd-user templated services are OS-native (linux desktop / server), `just` is paved-road (AgDR-0151), pnpm is paved-road (AgDR-0019). The unit file is ~20 lines, the recipe ~30 lines.

## Baseline & Deviations

**Baseline:** [pnpm — Git Worktrees for Multi-Agent Development](https://pnpm.io/next/git-worktrees) + [systemd.service(5) — templated units](https://www.freedesktop.org/software/systemd/man/systemd.service.html) + [Anthropic — Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) + [ThoughtWorks Radar Vol 34 — Team of coding agents](https://www.thoughtworks.com/radar/techniques/team-of-coding-agents) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528155500/https://pnpm.io/next/git-worktrees
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- pnpm.io documents `git worktree` + CAS store verbatim — unchanged.
- systemd.service(5) documents templated `%i` instance + `EnvironmentFile` + `Restart=on-failure` — the unit uses only standard fields.
- Anthropic harness doc remains sequential-only and silent on parallel-isolation — no upstream guidance to deviate from.
- ThoughtWorks Radar Vol 34 "Team of coding agents" Assess-class, silent on isolation primitive.

## Artifacts

- [templates/monorepo-base/justfile](../../templates/monorepo-base/justfile) — Tier-2 verification config (`work` / `sessions` / `work-stop` / `work-remove`)
- [templates/monorepo-base/deploy/systemd/spr-session@.service](../../templates/monorepo-base/deploy/systemd/spr-session@.service) — Tier-2 verification config (systemd-user template)
- [scripts/fitness/run-parallel-agent-isolation.ts](../../scripts/fitness/run-parallel-agent-isolation.ts) — Tier-2 fitness function
- pnpm + Git Worktrees for Multi-Agent Development: <https://pnpm.io/next/git-worktrees>
- systemd.service(5) — templated units: <https://www.freedesktop.org/software/systemd/man/systemd.service.html>
- loginctl enable-linger: <https://www.freedesktop.org/software/systemd/man/loginctl.html>
- Anthropic — Effective harnesses for long-running agents: <https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents>
- ThoughtWorks Radar Vol 34 — Team of coding agents: <https://www.thoughtworks.com/radar/techniques/team-of-coding-agents>
- Husky worktree handling issue #202: <https://github.com/typicode/husky/issues/202>
- Husky worktree handling issue #580: <https://github.com/typicode/husky/issues/580>
- Cross-references: [AgDR-0019](AgDR-0019-pnpm-as-package-manager.md), [AgDR-0011](AgDR-0011-git-as-version-control.md), [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md), [AgDR-0151](AgDR-0151-just-as-root-task-runner.md), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md), [AgDR-0168](AgDR-0168-long-running-agent-session-continuity.md), [AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md).
