---
id: AgDR-0239
timestamp: 2026-06-14T19:45:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-06-14
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/AGENTS.md
    sha256: 9e547bdffa7527928c33447ca146db138bd654a5e1dfe6c1f83b8c0f1d416d4e
---

# Agent CI-wait & work-in-progress flow baseline in `AGENTS.md`

> In the context of an agent doing CI-gated work, facing wall-clock lost idling on CI, I adopt DORA flow discipline: don't idle on CI (build the next item while it runs), bound in-flight PRs to runner capacity (WIP limit), keep PRs small, serialise only sync PRs (anti-tamper) — a two-way door.

## Context

- An LLM agent tends to **serialise**: open a PR, then block idle while its CI runs before starting the next item. Async CI is non-blocking, so this wastes wall-clock — a documented agent failure mode (blocking on an asynchronous operation) that a human contributor naturally avoids by multitasking. Per the AgDR-0159 double filter this is **AI-specific** and **non-inferable**, so it belongs in `AGENTS.md` alongside the [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) behavioural baseline.
- The throughput ceiling is the **shared self-hosted runner pool** ([AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md)): opening many PRs at once does not shorten wall-clock (their jobs queue on the same pool) and increases exposure to transient CI flakes — so "parallelise everything" is wrong; a **bounded** WIP is right.
- The one place ordering is genuinely mandatory is the paved-road **sync PR**: a consumer's `spr sync` re-vendors managed files, so sync N must merge before the next sync or it re-applies onto a drifted `main` (anti-tamper, [AgDR-0007](AgDR-0007-paved-road-lockfile-format-canonical-schema.md)).
- Gate A: no existing agent-operational AgDR (0157–0168) covers CI-flow/WIP; the adjacent [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) is the **token-budget** axis (not CI flow) and [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) is sub-agent fan-out — different axes, so this is a new record, not a rewrite.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **New paved AgDR + `AGENTS.md` rule** | Durable + generalizable (any agent + async CI); DORA-grounded; matches the agent-ops cluster pattern (an AgDR record + an `AGENTS.md` reflection, as 0160/0162/0163/0164) | One more `AGENTS.md` hash-pin to keep fresh |
| Extend AgDR-0164 (budget guardrails) | No new record | Conflates two axes (token budget ≠ CI flow) — violates the one-decision-per-record discipline |
| `AGENTS.local.md` note only (build-phase) | Lightest | Breaks "no decision without a record"; the kernel is durable, not transient → mis-scoped per the AgDR-0006 generalizability gate (paved, not local) |

## Decision

Chosen: **New paved AgDR + an `AGENTS.md` "CI-wait & work-in-progress flow" section**, because the governance rules + sources converge on it: the decide discipline mandates a record (rules out a bare note); the AgDR-0006 gate maps a generalizable policy to **paved** (rules out `AGENTS.local.md`); Gate A finds no covering AgDR and 0164 is a different axis (rules out a rewrite); and the sibling agent-ops AgDRs already pair an AgDR with an `AGENTS.md` reflection. The substance is **adopted from DORA** (WIP limits + small batches + flow efficiency), not invented.

The `AGENTS.md` baseline is three rules: (1) don't idle on CI — build the next item while it runs; (2) bound work-in-progress (a small number of small PRs in flight, matched to runner capacity); (3) serialise only paved-road sync PRs (anti-tamper). The OLS-specific amplifier (the `pnpm`-install CI flake that further caps useful concurrency until the runner image bakes `pnpm`) stays out of the generic template and lives with its own tracking issue.

## Consequences

- `templates/AGENTS.md` gains the section; every consumer inherits it on `spr sync`. The file's hash-pin (here + AgDR-0160) is refreshed to `9e547bdf…`.
- The agent fills CI wall-clock with the next item and keeps WIP bounded; merges still gate on green. Sync PRs stay strictly serialised.
- Two-way door: if runner capacity grows (e.g. the autoscaler raises the pool) or CI flake is eliminated, the WIP bound is simply re-tuned — no structural lock-in.

## Baseline & Deviations

**Baseline:** [DORA — Work-in-process limits](https://dora.dev/capabilities/wip-limits/) — **Accessed:** 2026-06-14
**Archived:** https://web.archive.org/web/20260521013510/https://dora.dev/capabilities/wip-limits/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- WIP limits must be **matched to capacity**, not maximal — directly the "bound concurrent PRs to the runner pool" rule.
- Good flow means teams **"aren't sitting idle"** (the page's flow-efficiency finding) — directly "don't idle on CI".
- **Working in small batches** is the companion capability for fast, triageable feedback — directly "keep each PR small".

The only deviation is the unit of work: DORA frames WIP/batches around feature work; here the unit is the **PR + its CI run** and the capacity constraint is the **shared runner pool**, not human attention — a faithful re-mapping of the same flow principle to an agent + self-hosted-CI context.

## Artifacts

- [DORA — Work-in-process limits](https://dora.dev/capabilities/wip-limits/)
- [DORA — Working in small batches](https://dora.dev/capabilities/working-in-small-batches/)
- [Martin Fowler — Continuous Integration (fast, async feedback)](https://martinfowler.com/articles/continuousIntegration.html)
