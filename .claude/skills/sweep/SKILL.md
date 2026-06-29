---
name: sweep
description: Active housekeeping pass on the project — open PRs, stale branches, orphan worktrees, open issues (incl. those from /api-test, /browser-test, /full-audit, /autofix), red CI runs, plus every operational surface declared in docs/sre/operational-surfaces.md (dashboards, error trackers, log queries, quality gates). Reads the generated inventory so the surface list never goes stale; uses tea/Forgejo, not gh. Detects + resolves on staging in a loop until discovery comes back empty.
---

# sweep — Active project housekeeping (loop until empty)

State of the project across source-control, CI, and the **generated operational-surface inventory**, then **resolves** what it finds on `staging` in a loop. Active, not observational.

## What to inspect comes from the corpus, not a frozen list

The runtime/process surfaces to triage are **not hand-listed here** — they are read from
[`docs/sre/operational-surfaces.md`](../../../docs/sre/operational-surfaces.md), auto-generated
from every AgDR's `operational_surface:` field by `gen-operational-surfaces.ts`
([AgDR-0215](../../../docs/agdr/AgDR-0215-operational-surface-frontmatter-and-sre-inventory.md),
on the `governs:`→GOVERNANCE-INDEX pattern). Each row gives a `tool`, a **locator**
(where to look) and an **inspect** question (what to look for). When a new observable tool
is adopted via `/decide`, it appears in that inventory automatically — so this skill never
drifts. **Phase 1 begins by reading that file**; the dimensions below are the organizing
frame, not the source of truth.

## Project parameters

Non-secret config, substituted at scaffold time:

```
REPOS           :
ORG             : ols
STAGING_BRANCH  : staging    (e.g. staging)
SSH_HOST        :           (e.g. user@host — optional, for infra checks)
```

Concrete surface URLs (GlitchTip / Grafana / Sonar / Pact / Unleash) are **not** parameters
here — they come from the generated inventory's `locator` column (consumer-specialized in its
`docs/agdr/local/` AgDRs).

**Secrets are NOT in this committed file** (gitleaks, AgDR-0013). The **forge token** for `tea`
lives in `tea`'s own login config (`tea login add`, `~/.config/tea/config.yml`, AgDR-0214) —
least-privilege `write:issue`/`read:repository`, **not** the `git push` credential, **not** the
central Secret Manager. Surface API tokens (`$GLITCHTIP_TOKEN`, `$GRAFANA_TOKEN`, `$SONAR_TOKEN`)
are read from the **environment** at runtime (sourced from OVHcloud Secret Manager, AgDR-0105, by
an env-bootstrap step). If a token's env var is unset, that surface is skipped (logged), not failed.

## Phase 0 — Autonomous run arming (default for /sweep, AgDR-0168)

`/sweep` **is** a drain command, and the PO has **pre-authorised** autonomous drain (AgDR-0168 +
`AGENTS.local.md`). So **arm the autonomous tier on entry, by default, and start draining.** Do
**NOT** ask the PO how to proceed; do **NOT** present a "how should I drive the backlog down?"
menu; do **NOT** call `AskUserQuestion` to pick a scope — just go. (The conditional "is this run
attended or unattended?" is gone on purpose: that ambiguity is what made the agent stop and ask.)

```bash
mkdir -p .agent-session
cat > .agent-session/autonomous.flag <<'JSON'
{"command":"/sweep","armed":true,"iter":0,"max_iter":40,"last_open_count":-1,"stable_done_checks":0,"stuck":0}
JSON
```

The **only** things that may interrupt the PO are the real gates — an AgDR write/rewrite, a
destructive prod op, a merge outside the project's auto-merge envelope — and each is routed to a
`needs-po-review` **issue**, never an interactive question. While the flag is armed the AgDR-0168
`PreToolUse` hook **mechanically denies `AskUserQuestion`**, so the agent physically cannot stop to
ask for direction; it proceeds on best judgment and defers true gates as issues (AgDR-0222).

The `Stop` hook force-continues this context each turn until the **done-oracle** (0 open issues
carrying no PO-owned label — `deferred` / `needs-po-review` — stable across 2 checks) holds — then
it disarms and pushes an ntfy `done`. The PO interrupts anytime with a single
`rm -f .agent-session/autonomous.flag` (no menu, no confirmation needed). The done-oracle needs
`.claude/autonomous.env` filled (forge base/owner/repo/token-file); if absent the hook fail-safes
to a normal stop (autonomy silently degrades to manual, never breaks a turn).

## Phase 1 — Systematic discovery (BEFORE any action)

Read the inventory, then run discovery in parallel via Task tool with `subagent_type: explore`
([AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) pattern #1). Collect into a prioritised list.

### Dimension 1 — Source control (Forgejo via `tea`, AgDR-0214)

For each repo in ``(run`tea`in the repo dir, or pass`--repo ols/<repo>`):

```bash
tea pulls list  --state open                 # open PRs (number, title, branch, mergeable)
tea issues list --state open                 # open issues (incl. audit/test-created)
# EXCLUDE issues carrying a PO-owned label — `deferred` (PO-parked) / `needs-po-review`
# (escalate-to-expert / PO-decides), per the paved-road-issue-from-finding taxonomy + AgDR-0222:
# never act on them, never count them toward done. Drop any issue whose labels include one.
git -C <repo> branch -r                       # remote branches
git -C <repo> worktree list                   # worktrees (orphan detection)
# Stale branches (no PR, no commit in 48 h):
git -C <repo> for-each-ref --format='%(refname:short) %(committerdate:iso)' refs/remotes/origin/
```

### Dimension 2 — CI/CD (Forgejo Actions, AgDR-0107)

`tea` has no Actions verb yet → use the REST API ([AgDR-0214](../../../docs/agdr/AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md) §"REST substrate"):

```bash
# Forge base URL = the origin remote host (no extra config; tea already knows it for Dimension 1)
FORGE_URL=$(git -C <repo> remote get-url origin | sed -E 's#^(git@\|https?://)([^:/]+).*#https://\2#')
for r in ; do
  curl -sf -H "Authorization: token $FORGE_TOKEN" \
    "$FORGE_URL/api/v1/repos/ols/$r/actions/tasks" \
    | jq '.workflow_runs[]? | select(.status=="failure" or .status=="running")'
done
```

### Dimension 3 — Infrastructure (optional)

If `` configured:

```bash
ssh -o ConnectTimeout=10  "df -h / && docker system df"
```

### Dimension 4 — Operational surfaces (from the generated inventory)

For **each row** in [`docs/sre/operational-surfaces.md`](../../../docs/sre/operational-surfaces.md),
query the `locator` and evaluate the row's `inspect` question. The inventory drives this — examples
of what the rows resolve to (illustrative, not exhaustive; the file is authoritative):

```bash
# glitchtip — unresolved runtime errors
curl -sf -H "Authorization: Bearer $GLITCHTIP_TOKEN" "<locator>"      # is:unresolved
# grafana — firing alerts + golden signals out of band
curl -sf -H "Authorization: Bearer $GRAFANA_TOKEN"   "<locator>"      # active alerts
# sonar (AgDR-0027) — quality gate status
curl -sf -H "Authorization: Bearer $SONAR_TOKEN"     "<locator>"      # gate == ERROR
# forgejo/renovate/pact/unleash — per the row's locator + inspect
```

A row whose token env var is unset is **skipped + logged**, not failed.

### Inventory emitted

```
SWEEP DISCOVERY:
  Source control : N open PRs, N open issues, N stale branches, N orphan worktrees
  CI/CD          : N failed runs, N in-progress
  Infra          : disk N%, docker N GB used
  Op-surfaces    : per inventory row — N errors, N alerts, N failed gates, N stale flags, …
  Total items    : N
```

## Phase 2 — Execution (target = `staging` only)

Target branch is **always** `staging` for autonomous actions. **Never** act autonomously on `main` / `production` — merges to main require the PO gate (branch-protection [AgDR-0018](../../../docs/agdr/AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md)).

| Finding                                                         | Autonomous action                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR ready (review done, CI green) → `staging`                    | Merge: `tea pulls <idx> merge` + post-merge cleanup                                                                                                                                                                                                                                                                                                                     |
| PR ready → `main`                                               | **PO gate** — escalate, do NOT merge                                                                                                                                                                                                                                                                                                                                    |
| PR blocked (CI red)                                             | Inspect the failed run (REST `/actions/tasks`) → fix → re-push                                                                                                                                                                                                                                                                                                          |
| PR awaiting review                                              | Spawn review subagent ([AgDR-0175](../../../docs/agdr/AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) PR-Agent OSS)                                                                                                                                                                                                                                 |
| Stale branch without PR (>48 h)                                 | `git push origin --delete <branch>` + local `git branch -d <branch>`                                                                                                                                                                                                                                                                                                    |
| Stale branch with open PR                                       | Address the PR first (above row)                                                                                                                                                                                                                                                                                                                                        |
| Orphan worktree                                                 | `git worktree remove <path>`                                                                                                                                                                                                                                                                                                                                            |
| Post-merge                                                      | `git checkout staging && git pull && git branch -d <branch>`                                                                                                                                                                                                                                                                                                            |
| Open issue with a PO-owned label (`deferred`/`needs-po-review`) | **Skip** — not autonomously fixable (paved-road-issue-from-finding taxonomy / AgDR-0222). Never act, never count toward done.                                                                                                                                                                                                                                           |
| Open issue (created by audit/test)                              | **Fix it directly** — read the issue, apply the minimal fix on an `autofix/<n>-<slug>` branch → PR. Do **NOT** re-run a full audit: the issue already describes the defect — draining = fixing existing issues, never re-finding them. Merge per the project's policy (paved default: PO gate; a consumer MAY relax via a local override). Close via `tea issues <n> …` |
| Disk > 80%                                                      | `docker system prune` (PO confirmation if prod host)                                                                                                                                                                                                                                                                                                                    |
| Op-surface finding (error / alert / gate / flag)                | Per the inventory row's `inspect`: investigate → fix → mark resolved via the surface's API; escalate to PO if infra                                                                                                                                                                                                                                                     |

## Phase 3 — Verification (mandatory loop)

Re-run Phase 1 in full.

- If new items detected → process them (back to Phase 2) → re-verify.
- **Declare "done" only when discovery returns empty** — not when the initial list is exhausted.

**Done criterion**: state of the system (0 critical item open across all dimensions), not exhaustion of the initial list. Items can appear during execution (CI runs that fail mid-sweep, issues created meanwhile, repos pushed during the pass). Issues carrying a PO-owned label (`deferred` / `needs-po-review`) do NOT count.

**When armed (Phase 0)**: on the done criterion, remove the sentinel so the next `Stop` lets the turn end — `rm -f .agent-session/autonomous.flag` (the `Stop` hook also self-disarms on done / `max_iter` / stuck, belt-and-suspenders).

Source: MAST failure modes "Incomplete Verification" (per [Cemri MASFT cited in AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md)) + SWEBOK v4 ch. 9 acceptance criteria.

## References

- **Surface inventory (source of truth)** : [AgDR-0215](../../../docs/agdr/AgDR-0215-operational-surface-frontmatter-and-sre-inventory.md) → `docs/sre/operational-surfaces.md`
- Forge CLI / token : [AgDR-0214](../../../docs/agdr/AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md) (`tea`, scoped agent token — not `gh`, not `git push` cred)
- Branch protection / merge gates : [AgDR-0018](../../../docs/agdr/AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md), [AgDR-0016](../../../docs/agdr/AgDR-0016-trunk-based-mainline-as-branching-strategy.md)
- CI platform : [AgDR-0107](../../../docs/agdr/AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md)
- PR review agent : [AgDR-0175](../../../docs/agdr/AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)
- Parallel discovery : [AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) pattern #1
