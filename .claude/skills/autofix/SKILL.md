---
name: autofix
description: Autonomous closed-loop quality remediation — discovers the project's verification surfaces at runtime (paved-road full-audit/api-test/browser-test/pentest/craft-sweep/ux-sweep + any consumer-local surface such as needs-sweep), runs them in parallel, creates issues for findings, applies minimal code fixes on short-lived branches opened as PRs to main, re-verifies, loops until every gate surface returns zero finding. Use when the user wants the project's defect backlog driven to zero autonomously.
---

# autofix — Autonomous remediation loop

Composes the project's verification surfaces — **discovered at runtime, never hardcoded** (so a consumer's local surfaces are picked up automatically) — and drives their findings to zero via autonomous fixes on short-lived feature branches opened as PRs to `main`. Reuses the existing skills — does **not** reimplement their procedures.

## Project parameters (substituted at scaffold time)

```
REPOS           :
ORG             : ols
```

> Trunk-based ([AgDR-0016](../../../docs/agdr/AgDR-0016-trunk-based-mainline-as-branching-strategy.md)): there is **no `staging` branch** — fixes go on `autofix/*` branches → PR to `main`, which auto-deploys to the staging **environment** ([AgDR-0109](../../../docs/agdr/AgDR-0109-deployment-promotion-strategy.md)). No backend/frontend URL params: each composed surface (`/api-test`, `/browser-test`, `/pentest`) **discovers its own target at runtime** (AgDR-0221).

## Operating principle

Loops `discover → track → fix → verify` until **every gate surface** returns zero finding. Stops only on that condition. (Advise-only surfaces don't gate "done" — their findings are routed per [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md); see Phase 1.)

### Always-gated actions (NEVER autonomous)

- Merge to `main` → PO gate (per [AgDR-0018](../../../docs/agdr/AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md))
- Destructive prod operations (DROP / FLUSHALL / `rm -rf`) → PO gate
- Secrets rotation → PO gate (per [AgDR-0105](../../../docs/agdr/AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md))

Everything else is autonomous: fix on an `autofix/*` branch → PR to `main`. (Merging that PR is the gated step above; the PR auto-deploys to the staging environment once merged.)

## Iteration N — Schema

### Phase 1 — Discover the surfaces, then run them (parallel)

**Do NOT hardcode the surface list.** Discover it at runtime — so a consumer's **local** surfaces
(e.g. OLS's `needs-sweep`, AgDR-LOCAL-0041) are included automatically and the loop never drifts as
surfaces are added/removed. One of the seven OLS surfaces is local precisely for this reason: a
frozen "four" (or "seven") would be wrong for the next consumer.

1. **Enumerate** the verification-surface skills available to the project. The paved road ships
   **six** — `full-audit`, `api-test`, `browser-test`, `pentest`, `craft-sweep`, `ux-sweep`; the
   breadth index of record is the **capability-coverage manifest**
   (`docs/qa/capability-coverage-manifest.json`, [AgDR-0228](../../../docs/agdr/AgDR-0228-capability-coverage-manifest-and-ledger.md)).
   A consumer MAY add **local** surfaces in its own `.opencode/skills/` — include **every** surface
   skill present, paved + local (enumerate the skills dir; the `*-sweep` skills and the four
   audit/test skills are the surfaces).
2. **Classify** each discovered surface's tier (this drives termination, below):
   - **gate** — `full-audit` / `api-test` / `browser-test` / `pentest`, plus the **mechanical** tier
     of any sweep: findings are defects → they **must reach zero** to declare done.
   - **advise-only** — the **judgment** tier of the sweeps (`craft-sweep`, `ux-sweep`) and local
     advise surfaces (`needs-sweep`): findings are **routed per [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md)**
     (a fetchable authoritative source → the agent applies the fix; expertise / goal / taste → a
     `needs-po-review` issue). They do **not** gate "done".
3. **Spawn one worker per discovered surface in parallel** via Task tool — this matches
   **[AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) pattern #1** (audit-parallelisable, fresh context). Each composed skill discovers its
   own target/surface at runtime ([AgDR-0221](../../../docs/agdr/AgDR-0221-skill-command-authoring-discipline.md)), so no URL is passed. `pentest` is the dynamic adversarial
   surface ([AgDR-0199](../../../docs/agdr/AgDR-0199-pentest-as-dynamic-adversarial-verification.md), NIST SSDF PW.8). Wait for all workers to return; collect findings.

**Termination criterion**: when **every gate surface** returns zero finding → emit final report and
**STOP**. Advise-only findings that have already been routed (auto-fixed, or filed as
`needs-po-review`) do **not** block termination — consistent with the AgDR-0168 done-oracle, which
excludes PO-owned labels (`deferred` / `needs-po-review`).

### Phase 2 — Dedupe + triage

Consolidate findings:

1. Group by target repo (which repo owns the fix?).
2. Dedupe across workers (same `file:line` reported by multiple workers).
3. Sort: CRITIQUE > MAJEUR > MINEUR (INFO discarded — report only, no fix).

```
TRIAGE ITERATION N:
  CRITIQUE : N findings → N issues
  MAJEUR   : N findings → N issues
  MINEUR   : N findings → 1 batch issue
  INFO     : N findings → ignored
  Actionable total : N
```

### Phase 3 — Issue creation (delegated)

For each actionable finding (CRITIQUE / MAJEUR / MINEUR batch), invoke the **[paved-road-issue-from-finding](../paved-road-issue-from-finding/SKILL.md)** skill (Worker A/B/C already do this in their own step 5/6 — this phase only handles items not already issued, e.g. newly-deduped batches).

### Phase 4 — Autonomous fixes (severity-descending)

For each created issue, in order CRITIQUE → MAJEUR → MINEUR:

1. **Analyse** the finding — identify file:line.
2. **Branch** from `main` of the owning repo:

   ```bash
   git -C <repo> checkout main \
     && git -C <repo> pull \
     && git -C <repo> checkout -b autofix/<issue-number>-<slug>
   ```

3. **Fix** — apply the minimal correction described in the finding. Long mechanical fixes SHOULD be delegated via Task tool to a `pattern: cheap-exec` subagent if the project has configured one (per AgDR-0167 pattern #2 / [AgDR-0157](../../../docs/agdr/AgDR-0157-opencode-as-primary-ai-coding-agent.md) plan/exec hybrid). **Failing committed `@playwright/test` spec:** hand it to the Playwright **healer** agent first ([AgDR-0238](../../../docs/agdr/AgDR-0238-playwright-agent-division-and-test-agents.md), `init-agents` definitions — it replays, patches, re-runs); fall back to a manual fix only if the healer fails, and treat a healer-skipped test as an app bug (fix the app, not the test).
4. **Verify locally** — run the test suite for the affected domain only.
5. **Commit** — Conventional Commits per [AgDR-0014](../../../docs/agdr/AgDR-0014-conventional-commits-adoption.md):

   ```
   fix(<scope>): <description> — closes #<issue-number>
   ```

6. **Push + PR to `main`** (Forgejo forge client per [AgDR-0214](../../../docs/agdr/AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md) — `tea`, not `gh`):

   ```bash
   tea pulls create --repo {{ORG}}/<repo> --base main \
     --title "<commit subject>" --description "<finding excerpt + closes #N>"
   ```

7. **Close the issue**:

   ```bash
   tea issues close <number> --repo {{ORG}}/<repo>
   ```

If a fix is not autonomously possible (architecture decision, secret required, critical path) → leave the issue open + add label `needs-po-review` → continue with the next issue. Do not block.

### Phase 5 — Targeted verification

Re-run only the verification surfaces touched by phase-4 fixes:

- API touched → re-invoke [`api-test`](../api-test/SKILL.md) scoped to affected endpoints
- Frontend touched → re-invoke [`browser-test`](../browser-test/SKILL.md) scoped to affected routes
- Authz / guards / CASL / RLS touched → re-invoke [`pentest`](../pentest/SKILL.md) scoped to affected endpoints (axis C primarily)
- Shared code touched → re-invoke all relevant surfaces

New findings → back to phase 3 within this iteration.

### Phase 6 — Back to phase 1

Run a full iteration again. **Phase 1 is the only official "done" criterion** — phases 2-5 can miss items that emerged during execution.

## Final report (emitted when phase 1 returns empty)

```
AUTOFIX — FINAL REPORT
Iterations run    : N
Issues created    : N (CRITIQUE: N, MAJEUR: N, MINEUR: N batches)
Issues closed     : N
Issues needs-po   : N (listed)
PRs created       : N (listed)
Estimated duration: Nh

FINAL STATE (one line per DISCOVERED gate surface — list reflects what Phase 1 enumerated):
  <gate-surface-1>  → 0 finding
  <gate-surface-2>  → 0 finding
  …                 (e.g. full-audit / api-test / browser-test / pentest → 0; pentest axes A+B+C+D clear)
  Advise-only       : N findings routed — M auto-fixed (source-settled), K → needs-po-review

STATUS: DONE ✓
```

## References

- **Surface discovery (not hardcoded)** : [AgDR-0228](../../../docs/agdr/AgDR-0228-capability-coverage-manifest-and-ledger.md) capability-coverage manifest (breadth index of record) + the `*-sweep` / audit-test skills present in the skills dir (paved + consumer-local)
- **Finding-resolution routing** (gate vs advise-only, where advise-only findings go) : [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md)
- Gate surfaces : [`full-audit`](../full-audit/SKILL.md) · [`api-test`](../api-test/SKILL.md) · [`browser-test`](../browser-test/SKILL.md) · [`pentest`](../pentest/SKILL.md) (per [AgDR-0199](../../../docs/agdr/AgDR-0199-pentest-as-dynamic-adversarial-verification.md) — NIST SSDF PW.8 dynamic adversarial surface, on-demand complement to [AgDR-0120](../../../docs/agdr/AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md) CI-cron DAST stack)
- Two-tier sweeps (mechanical → gate · judgment → advise-only) : [`craft-sweep`](../craft-sweep/SKILL.md) · [`ux-sweep`](../ux-sweep/SKILL.md). Consumer-local advise surfaces (e.g. `needs-sweep`, AgDR-LOCAL-0041) are discovered the same way.
- `sweep` : [skill](../sweep/SKILL.md) (drains the existing issue backlog — runs separately; not part of the autofix find→fix loop)
- Issue creation : [`paved-road-issue-from-finding`](../paved-road-issue-from-finding/SKILL.md)
- Parallel orchestration : [AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) patterns #1 + #2
- Plan/exec hybrid : [AgDR-0157](../../../docs/agdr/AgDR-0157-opencode-as-primary-ai-coding-agent.md)
- Conventional commits : [AgDR-0014](../../../docs/agdr/AgDR-0014-conventional-commits-adoption.md)
- Branch protection : [AgDR-0018](../../../docs/agdr/AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md)
