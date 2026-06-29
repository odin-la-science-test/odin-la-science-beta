---
id: AgDR-0192
timestamp: 2026-05-17T19:30:00Z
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
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/agents-md-maintenance-discipline.md
---

# Procedural maintenance discipline for the `AGENTS.md` family — PR-review staleness check sourced to Tech Radar Vol 34

> In the context of paved-road `AGENTS.md` files accumulating drift over time (Radar Vol 34 "Agent Instruction Bloat" caution), I decided procedural PR-review staleness check applying "continuously refine toward a minimal, coherent set" (Radar Adopt), to achieve drift prevention by active human curation, accepting maintenance is reviewer-judgment not mechanical drift detection.

## Context

- The paved road adopts `AGENTS.md` as canonical agent-config entrypoint at root ([AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md)) and nested per package ([AgDR-0191](AgDR-0191-nested-agents-md-per-package.md)), authored under ≤200-line + non-inferable-only discipline ([AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md)). What is **not yet codified** is how these files stay accurate as the underlying code evolves — the *temporal* dimension of context engineering.
- The maintenance gap is empirically measurable: the ETH Zurich study [arXiv:2602.11988](https://arxiv.org/abs/2602.11988) shows AGENTS.md misuse degrades agent performance (−3% success / +20% cost for LLM-generated context files; +4% success only when human-written and limited to non-inferable details). Drift is the operational mechanism by which a once-accurate file slides into the LLM-generated-equivalent failure mode.
- ThoughtWorks Tech Radar Vol 34 (April 2026) places three convergent blips that bracket the maintenance problem:
  - **"Context Engineering"** (Adopt): *"Treating AI context as a static text box is a fast track to hallucinations. To build resilient enterprise agents, teams must engineer context as a dynamic, precisely managed pipeline."* — endorses continuous oversight as the canonical posture.
  - **"Curated Shared Instructions for Software Teams"** (Adopt): paved-road repository templates are the right distribution channel; *"as architecture and coding standards evolve, both the reference application and embedded instructions can be updated"* — endorses template + content co-evolution.
  - **"Agent Instruction Bloat"** (Caution): *"Context files such as AGENTS.md and CLAUDE.md tend to accumulate over time... Be deliberate and selective with instructions, adding them as needed and continuously refine toward a minimal, coherent set."* — names the failure mode and prescribes the corrective discipline.
- Vendor canonical docs verified May 2026 do **not** provide a maintenance mechanism beyond vague periodic-review prompts: Anthropic Claude Code memory doc (<https://code.claude.com/docs/en/memory>) says "Review your CLAUDE.md files... periodically to remove outdated or conflicting instructions" — procedural, not mechanical; Anthropic engineering "Effective context engineering for AI agents" post does not describe a maintenance discipline (verified by WebFetch); `agents.md` spec is silent on maintenance; Cursor docs are silent. **No vendor proposes mechanical drift detection. Radar Vol 34 is the strongest publicly-available source on the maintenance discipline, and it prescribes human curation, not automation.**
- This decision is **orthogonal to [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md)**: that AgDR governs *how to write* a single file at a single moment (size, structure, non-inferable content). This AgDR governs *how the file stays accurate over time as the surrounding code changes*. The two checklists are complementary, not overlapping.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **PR-review staleness checklist applied per-AGENTS.md touched by surrounding code (chosen)** | Sourced to Radar Vol 34 (3 convergent Adopt/Caution blips); aligns with [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) PR-review pattern already in paved road; tier-3 verification artefact slots into existing review surface; zero new tooling; explicitly names the failure mode (Bloat) and the corrective posture (continuous refinement) | Procedural — relies on reviewer discipline; no mechanical drift detection; effectiveness measurable only by trailing PR-review feedback |
| Bespoke automated drift detector (e.g. last-touched-timestamp on AGENTS.md vs. last-touched on adjacent code) | Mechanical signal; could be a tier-2 fitness function | No canonical vendor or peer-reviewed precedent — invents criteria, contradicts [feedback_no_heuristic_verification] paved-road memory; high false-positive rate (legitimate stability is indistinguishable from neglect); contradicts boring-choice discipline ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)) |
| Mandatory periodic review cadence (quarterly audit of all AGENTS.md) | Documented review touchpoint | No source endorses calendar-based review for this content; "Curated Shared Instructions" Adopt framing is event-driven (when standards evolve), not calendar-driven; risk of rubber-stamping the quarterly audit |
| Status-quo (rely on [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) authoring discipline alone) | Zero new artefact | Authoring discipline does not catch *temporal* drift; Radar Vol 34 "Agent Instruction Bloat" explicitly names this gap; ETH arXiv:2602.11988 measures the cost of letting it slide |
| LLM-as-judge weekly review of all AGENTS.md vs. recent commits | Automated coverage | Radar Vol 34 explicitly states "hand-written instruction files outperform LLM-generated ones" → using an LLM to maintain context files contradicts the source we are adopting; prompt-injection / hallucination risk |

## Decision

Chosen: **procedural PR-review staleness checklist** ([fragments/checklists/agents-md-maintenance-discipline.md](../../fragments/checklists/agents-md-maintenance-discipline.md)) applied per-AGENTS.md touched in the PR's blast-radius, because the Y-statement identifies ThoughtWorks Tech Radar Vol 34 (3 convergent Adopt/Caution blips) as the strongest publicly-available source on AGENTS.md maintenance, that source prescribes **active human curation** (not automation), and the paved road already has a PR-review surface ([AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md)) to attach the checklist to — minimum-new-artefact, maximum-source-fidelity.

## Consequences

- **Tier-3 verification artefact**: [fragments/checklists/agents-md-maintenance-discipline.md](../../fragments/checklists/agents-md-maintenance-discipline.md) is the canonical checklist; reviewers apply it on every PR whose diff touches a path with a local `AGENTS.md` or a domain referenced by one.
- **Cross-references with [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md)**: the authoring checklist remains the form/content gate at write-time; this maintenance checklist is the temporal gate at PR-time. Both can fire on the same PR.
- **Cross-reference with [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md)**: this checklist is one of the items a PR reviewer applies; it adds a discrete review step, not a parallel review process.
- **No mechanical drift detection**: this AgDR deliberately rejects the bespoke timestamp-comparison option; "drift" is a judgement call applied by the reviewer reading both the PR diff and the relevant `AGENTS.md`. The reviewer's failure mode (missing drift, or false-positive flagging stability as drift) is accepted as the cost of staying within sourced practice.
- **Effectiveness signal**: trailing PR-review feedback ("the agent failed because rule X in `auth/AGENTS.md` was already wrong before this PR") is the only signal the discipline is failing. There is no Prometheus metric, no dashboard.
- **Migration path if superseded**: delete the checklist file, remove this AgDR's reference from the PR-review process. No code to remove, no infra to dismantle.

### Trip wires / re-evaluation triggers

- **Reopen** if Anthropic / `agents.md` spec / Cursor / OpenCode publishes a maintenance discipline — adopt the new sourced mechanism, retire the procedural-only posture.
- **Reopen** if a peer-reviewed paper publishes a measurable mechanical drift-detection method for context files with named-org production adoption — re-evaluate the tier-2 fitness function option that this AgDR rejected.
- **Reopen** if trailing PR-review feedback shows the procedural discipline is consistently failing (≥3 documented incidents per quarter where an LLM agent produced wrong output due to a stale `AGENTS.md` rule that survived multiple PR reviews) — escalate from tier-3 procedural to tier-2 mechanical despite the source-fidelity cost.
- **Reopen** when [AgDR-0191](AgDR-0191-nested-agents-md-per-package.md) is retired or superseded (the per-package nested files were a primary driver of the maintenance load).

### Token budget

McKinley innovation tokens spent: **0**. Procedural PR-review checklists are the canonical paved-road pattern for non-mechanical disciplines (see [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rules 5–10, and the existing `fragments/checklists/` corpus). Sourcing to ThoughtWorks Tech Radar (a recognised industry-analyst publication already cited elsewhere in the corpus for technique adoption) is well-precedented.

## Baseline & Deviations

**Baseline:** [ThoughtWorks Tech Radar Vol 34 — Techniques](https://www.thoughtworks.com/radar/techniques) — **Accessed:** 2026-05-17
**Archived:** https://web.archive.org/web/20260517182635/https://www.thoughtworks.com/radar/techniques
**SourceTier:** independent-press
**Alignment:** Full

**Verified aspects:**

- The blip **"Context Engineering"** (Adopt) is adopted verbatim as the posture statement — *"continuous oversight rather than set-and-forget"* — and translated into the "Continuous oversight" checklist section.
- The blip **"Agent Instruction Bloat"** (Caution) is adopted verbatim as the failure-mode framing — *"continuously refine toward a minimal, coherent set"* and *"requiring active human curation"* — and translated into the "Minimal coherent set" + "Human curation" checklist sections.
- The blip **"Curated Shared Instructions for Software Teams"** (Adopt) endorsement of the paved-road template + per-project AGENTS.md pattern — *"both the reference application and embedded instructions can be updated"* — is adopted as the rationale for applying this discipline both at template-evolution time and at consumer-project PR time.

## Artifacts

- [fragments/checklists/agents-md-maintenance-discipline.md](../../fragments/checklists/agents-md-maintenance-discipline.md) — Tier-3 verification artefact; the canonical PR-review staleness checklist authored as part of this AgDR.
- ThoughtWorks Tech Radar Vol 34 — Techniques (April 2026): <https://www.thoughtworks.com/radar/techniques>
  - "Context Engineering" (Adopt) blip
  - "Curated Shared Instructions for Software Teams" (Adopt) blip
  - "Agent Instruction Bloat" (Caution) blip
- Wayback snapshot of the Radar Techniques page (anti-link-rot per [AgDR-0176](AgDR-0176-citation-source-quality-extension.md)): <https://web.archive.org/web/20260517182635/https://www.thoughtworks.com/radar/techniques>
- ETH Zurich empirical study on AGENTS.md effectiveness (informs the human-curation rationale): <https://arxiv.org/abs/2602.11988>
- Anthropic Claude Code memory documentation (vague periodic-review prompt only — does not provide a maintenance mechanism): <https://code.claude.com/docs/en/memory>
- Anthropic engineering "Effective context engineering for AI agents" (verified to NOT describe a maintenance discipline — cited for completeness): <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- Cross-references: [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) (AGENTS.md canonical), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) (authoring discipline this AgDR is orthogonal to), [AgDR-0191](AgDR-0191-nested-agents-md-per-package.md) (nested mechanism this AgDR maintains), [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) (PR-review process this checklist plugs into), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) (Archived + SourceTier discipline applied here).
