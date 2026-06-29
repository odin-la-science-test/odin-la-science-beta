---
id: AgDR-0182
timestamp: 2026-05-14T19:30:00Z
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
    mechanism: script
    invocation: automated
    script: scripts/fitness/gen-governance-index.ts
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/ai-agent-grounding.md
---

# AI agent grounding — `tool_choice: any` + Grep over `docs/agdr/` + auto-derived code→AgDR governance index

> In the context of AI agents proposing architectural decisions in a 200+ AgDR corpus where grep-based grounding is probabilistic and silently misses local decisions, I decided to enforce retrieval via `tool_choice: any` + Grep AND an auto-derived code→AgDR governance index, to achieve deterministic grounding, accepting a `governs:` glob per subsystem decision.

## Context

- **Existing AI-agent coverage** (per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) through [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md), 14 AgDRs in the AI-agent series): OpenCode primary, AGENTS.md authoring, behavioural guardrails, adversarial input discipline, tool permissions, secret handling, budgets, MCP baseline ([Context7](https://github.com/upstash/context7) default for external docs), provider stack (Bedrock + LiteLLM), PR reviewer (PR-Agent). **What is NOT covered**: a mechanism that *forces* the agent to retrieve before answering, as opposed to merely making retrieval available.
- **Measured grounding failure rates** (verified May 2026):
 - [Vectara HHEM-2.3 leaderboard](https://github.com/vectara/hallucination-leaderboard) (updated 2026-05-11): Claude Opus 4.7 12.0%, Opus 4.5 10.9%, Gemini 2.5 Pro 7.0% on grounded summarisation. Reasoning models do *worse*, not better, on grounded tasks.
 - [Google Research — FACTS Grounding arXiv:2501.03200](https://arxiv.org/abs/2501.03200) (Jan 2025, authors Jacovi/Wang/Alberti et al. — Google Research): 32k-token grounded prompts with ensemble-judging.
 - [Chroma Context Rot research](https://research.trychroma.com/context-rot) (2025): 18 frontier models tested; "lost-in-the-middle" 30%+ accuracy drops; "distractor interference" with similar-but-wrong chunks actively misleads.
 - [Measuring Sycophancy in Multi-turn Dialogues, arXiv:2505.23840](https://arxiv.org/html/2505.23840v4) (May 2025): ToF/NoF sycophancy metrics across debate / unethical / false-presupposition scenarios on GPT-4o, Claude-3.5-Sonnet, Gemini-1.5-Pro show consistent multi-turn sycophancy.
 - [METR July 2025 study](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/): senior OSS devs using AI tools were 19% slower in reality while self-reporting 20% faster (39-point perception gap).
 - **In-paved-road empirical evidence (May 2026 research passes)**: 2 AI-farm citations laundered through two sub-agent passes; 1 sub-agent mis-claim (URL flagged hallucinated, actually live); 1 inverted claim (jwkenney rejecting `--check --diff` cited as endorsement). All caught only by subsequent WebFetch verification — exactly the pattern [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) closes for citation quality.
- **Anthropic API primitives 2025-2026** (verified, GA):
 - [`tool_choice: {"type":"any"}` / `{"type":"tool","name":"..."}`](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools) — forces tool call this turn; `strict: true` schema-validates inputs.
 - [Extended thinking](https://platform.claude.com/docs/en/build-with-claude/extended-thinking) — documents the `tool_choice: any` incompatibility (`any` + extended-thinking 400s; per-sub-agent choice).
 - Citations API (GA June 2025) — referenced in [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md) for external docs, NOT in scope for internal AgDR markdown.
- **Existing retrieval surfaces already deployed** (no new tooling needed):
 - [Context7 MCP](https://github.com/upstash/context7) for external vendor docs (per [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md)).
 - Claude Code + OpenCode native `Read`, `Grep`, `Glob` tools over the local filesystem — including `docs/agdr/`.
 - AGENTS.md as the natural instruction surface (per [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) / [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md)).
- **Scope explicitly excluded** at this paved-road's current state:
 - Bespoke AgDR-MCP server indexing the 175 AgDRs — forced-synthesis with no named-org production case; deferred until architectural-PR rate justifies the build cost.
 - CI Claude-as-judge citation verifier (RAGAS / faithfulness gate) — premature gold-plating at < 5 arch PRs/month; the verifier itself is a prompt-injection target via cited content per red-team analysis.
 - Anthropic memory tool `memory_20250818` — orthogonal (cross-session state, not corpus retrieval).
- **Re-evaluation trigger to revisit deferred layers**: architectural-PR rate > 20/month sustained for a quarter, OR SOC2 auditor specifically requires citation-verification evidence beyond the [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) `Archived:` + deny-list discipline.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **(d) `tool_choice: any` + existing Grep/Read on docs/agdr/ + AGENTS.md instruction (chosen)** | Uses Anthropic GA primitive + already-deployed harness tools; zero new tooling; structurally rejects ungrounded answers; reversible in one config edit; matches paved-road scale | Empty-query tool call passes the gate (compliance theatre); incompatible with extended thinking on architectural sub-agents; not the gold-plated stack |
| (a) Prompt-level only (AGENTS.md "always cite AgDR") | Zero infrastructure | Defeated by context rot + sycophancy per published evidence; insufficient per in-paved-road 14% rate |
| (b) Build bespoke AgDR-MCP server (Context7-style for internal AgDRs) | Best retrieval ergonomics; specialised filter tools | Forced-synthesis with no named-org precedent; premature at current paved-road scale; substantial build cost (~2 dev days + ongoing maintenance) |
| (c) Citations API + Claude-as-judge CI verifier | Post-gen safety net; SOC2-friendly artifact | Premature gold-plating at < 5 arch PRs/month; verifier itself is prompt-injection target (red-team finding); Citations API does not operate on internal markdown AgDRs |
| (b) + (c) + (d) combined (the originally proposed stack) | Defence-in-depth; complete | Three decisions bundled (Y-statement violation); 4-VPS scale does not justify; AgDR-MCP forced-synthesis dressed as "necessary" |
| Stuff all 175 AgDRs into AGENTS.md | Maximum context | Chroma Context Rot research: catastrophic; 30%+ accuracy drops; "lost-in-the-middle" |
| Anthropic memory tool only | Anthropic-blessed | Wrong scope (cross-session state, not corpus retrieval) |
| Manual human review of every AI-generated PR | Maximum control | Defeats AI productivity reason; not the scope of this AgDR |

## Decision

Chosen: **`tool_choice: any` on architectural-decision sub-agents + existing Grep/Read/Glob over `docs/agdr/` + AGENTS.md instruction "for any architectural question, first Grep docs/agdr/ to find relevant decisions" + deferral of MCP server and CI verifier**, because (1) **the Anthropic `tool_choice` primitive is GA and boring** — documented, schema-validated, deployed for over a year; (2) **the retrieval surface already exists** — Claude Code + OpenCode ship Grep/Read/Glob tools, `docs/agdr/` is a markdown corpus already indexed by filesystem; (3) **zero new tooling cost** — no MCP server, no CI workflow, no verifier model invocations; AGENTS.md update + per-sub-agent harness config flag are the only artefacts; (4) **scale matches** — at < 5 architectural PRs/month, the bespoke AgDR-MCP build cost is unjustified; the deferral is explicit with named re-evaluation triggers (PR rate > 20/month sustained, or SOC2 auditor ask); (5) **honest about residual gaps** — empty-query tool calls pass the gate (compliance theatre), but the AGENTS.md instruction + PR review are the human counterweight; the prompt-injection risk on a Claude-as-judge verifier is moot because no such verifier is built; (6) **leverages existing AgDR ecosystem** — [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) closes citation-source-quality, [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md) closes external retrieval, this AgDR adds the *forced-retrieval* layer; together they are necessary-and-sufficient for the current scale; (7) **trade-offs accepted**: empty-query bypass passes the API gate, extended thinking off on architectural sub-agents only (per-sub-agent choice — code-writing sub-agents retain it). 0 McKinley innovation tokens spent (Anthropic GA primitive + existing harness tools, no new boundary).

### The governance index — deterministic bidirectional traceability (added 2026-05-29)

The Grep-before-decide rule above is the *probabilistic* half: it relies on the agent searching the right places — and remembering `docs/agdr/local/`. A confirmed near-miss exposed the gap: a session designing a collection-view refactor read only the paved-road view AgDRs (0207/0209) and almost shipped a standalone view-registry before discovering that AgDR-LOCAL-0004 (the `ModuleDefinition` contract), LOCAL-0012 (inter-module SPI) and LOCAL-0005 (dual shell) govern that subsystem and dictate a different shape. Nothing *surfaced* those constraints.

The *deterministic* half is an **auto-derived index that traces both directions** between a decision and its artefacts — code, tests, and documentation — the full RTM, not only one axis:

- **`governs:` frontmatter field** — each AgDR may declare globs of the code it governs, beyond its single `verification_config`. The author sets it once, when they already know the scope. Single source of truth in the frontmatter (the GitHub SERVICEOWNERS-generates-CODEOWNERS pattern).
- **Backward (code → AgDR)** — `scripts/fitness/gen-governance-index.ts` inverts every `governs:` + `verifications[].config|script` path into a `code-path → governing-AgDRs` table in `docs/agdr/GOVERNANCE-INDEX.md`, **local AgDRs on equal footing**.
- **Forward (AgDR → docs)** — the same script inverts every doc's existing `agdr_refs:` frontmatter into an `AgDR → documentation` table, so each decision links to the docs that explain it **across the whole Diátaxis tree** (how-to / reference / explanation / architecture / runbooks), not only architecture notes. This realises the artefact type the corpus was missing: **documentation** as a first-class traced artefact.
- **Tests** need no separate field — a decision's tests trace through the **same `governs:` globs** (spec files live under the governed paths) and through the **`verifications:` paths** (the fitness scripts). The RTM triad (code · tests · docs) is therefore complete without a fourth mechanism.
- Both tables are generated between codegen markers (per [AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md)). `--write` updates; a bare run diff-checks and fails CI if stale (a `mechanism: script` fitness function, [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md)).
- **AGENTS.md** upgrades the instruction from *"Grep `docs/agdr/`"* to *"look the path up in `GOVERNANCE-INDEX.md`, then read the named decisions"* — for a given file the governing decisions become a **lookup, not a search**, and from a decision the explaining docs are one hop away.

This is **established traceability**: a Requirements Traceability Matrix is bidirectional and multi-artefact (decision↔code, decision↔test, decision↔doc). The corpus had only the forward `verification_config` link; the index now realises the rest. It is the sibling of the [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) §7b verification catalogue — same codegen mechanism, the governance axis instead of the verification axis. 0 innovation tokens (RTM + CODEOWNERS-style governance-as-code are decades old).

## Consequences

- **Harness configuration** (per-sub-agent):
 - Architectural-decision sub-agents (Claude Code custom subagents with names like `architectural-decision`, `agdr-author`, `paved-road-reviewer`) configured with `tool_choice: {"type":"any"}` AND `disable_extended_thinking: true` in their frontmatter or harness config. Available tools include `Grep`, `Read`, `Glob`, plus Context7 MCP tools (per [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md)).
 - Code-writing / test-running / debugging sub-agents retain default `tool_choice: auto` and keep extended thinking enabled.
- **AGENTS.md update** at the repo root (per [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md)):
 - New section "Architectural decisions and AgDRs" with instruction: *"Before proposing or modifying any architectural decision, first run `Grep` over `docs/agdr/` to find related existing AgDRs. Cite the relevant AgDR slug(s) in your response. Do not propose decisions that contradict existing executed AgDRs without first reading them. If retrieval returns nothing, state that explicitly."*
- **Operator runbook**: [fragments/runbooks/ai-agent-grounding.md](../../fragments/runbooks/ai-agent-grounding.md) — how to verify the configuration is correct on a fresh consumer-project clone; how to add a new architectural sub-agent; how to verify `tool_choice: any` is set; what to do if a sub-agent disregards the AGENTS.md instruction.
- **Empirical metric** (light-touch, no new infra): the harness logs tool calls per turn; periodic manual review samples 5-10 architectural sub-agent transcripts per month to verify `Grep docs/agdr/` was actually called and consumed before the final answer. Not a CI gate, not a Prometheus metric — a human discipline check during PR review.
- **Re-evaluation triggers** (explicitly named):
 - Architectural-PR rate > 20/month sustained for a quarter → re-evaluate building the AgDR-MCP server for better retrieval ergonomics.
 - SOC2 auditor specifically asks for citation-verification evidence beyond [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) `Archived:` + deny-list discipline → re-evaluate adding the Citations API + Claude-as-judge CI verifier.
 - Anthropic ships a first-party internal-corpus-retrieval primitive → adopt it and retire the Grep-based fallback.
 - Empty-query bypass becomes an observed failure mode at review → tighten via lightweight sub-agent instruction (e.g. "the search must use a non-empty query and consume ≥1 result").
- **Migration path** if superseded: revert the harness `tool_choice` setting (one config edit), revert the AGENTS.md addition (one diff). No code to remove, no infra to dismantle.
- **Limits acknowledged**:
 - **Empty-query bypass**: the Anthropic API does not check tool-call quality. A motivated cheater calls `Grep("")` and the gate passes. AGENTS.md text + PR review are the human counterweights.
 - **No verifier layer**: post-generation citation entailment is not checked. [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) closes URL-quality at AgDR write-time; PR review closes entailment for now.
 - **No internal-corpus MCP**: Grep over `docs/agdr/` is keyword-shaped; semantic queries that match concept but not keyword are missed. AGENTS.md instruction guides the agent to try multiple keyword variations.
 - **Extended-thinking trade-off**: architectural sub-agents cannot use extended thinking. If a future architectural decision genuinely needs deep reasoning, a two-turn pattern (turn 1 = grounded retrieval with `tool_choice: any`; turn 2 = `tool_choice: none` with extended thinking on the retrieved context) is documented in the runbook.

## Baseline & Deviations

**Baseline:** [Anthropic — Define tools (tool use)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools) — **Accessed:** 2026-05-14
**Archived:** https://web.archive.org/web/20260514182004/https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `tool_choice` default | Anthropic default = `auto` (model decides) | `any` on architectural sub-agents, `auto` elsewhere | Architectural decisions must ground in AgDRs; code-writing turns are free |
| Extended thinking | Vendor offers as separate primitive, compatible with most tool_choice modes | Disabled on architectural sub-agents (where `tool_choice: any` is set) | Documented Anthropic incompatibility — `any` + extended-thinking 400s |
| Retrieval surface | Vendor docs frame tool use generically | Existing Grep/Read/Glob over `docs/agdr/` + Context7 MCP — no bespoke retrieval server | Paved-road scale (< 5 arch PRs/month) does not justify building an internal-corpus MCP server; deferred with named re-evaluation triggers |
| Post-generation citation verifier | Citations API is GA (June 2025) | Not in scope at this scale | Premature gold-plating; verifier itself is prompt-injection target; re-evaluate at SOC2 audit time |
| Grounding determinism | Forced retrieval relies on the agent searching the right places | Add an auto-derived code→AgDR governance index (`governs:` field → generated `GOVERNANCE-INDEX.md`) so a file's governing decisions are looked up, not searched | Grep is probabilistic and silently missed local decisions; backward traceability (RTM) + governance-as-code (CODEOWNERS/SERVICEOWNERS) call for a generated reverse-map at scale |

## Artifacts

- This AgDR
- [fragments/runbooks/ai-agent-grounding.md](../../fragments/runbooks/ai-agent-grounding.md) — operator runbook (to be created at execution time)
- `governs:` frontmatter field ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md) template extension) + `scripts/fitness/gen-governance-index.ts` + `docs/agdr/GOVERNANCE-INDEX.md` (generated, codegen-with-markers) — the deterministic governance index
- Backward-traceability sources: [Requirements Traceability Matrix — bidirectional (Jama)](https://www.jamasoftware.com/requirements-management-guide/requirements-traceability/traceability-matrix/), [GitHub — SERVICEOWNERS generates CODEOWNERS](https://github.blog/engineering/architecture-optimization/how-we-organize-and-get-things-done-with-serviceowners/), [arXiv:2602.20478 — Codified Context (trigger tables)](https://arxiv.org/abs/2602.20478)
- Companion AgDRs: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (OpenCode primary), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) (AGENTS.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) (AGENTS.md authoring), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) (behavioural guardrails), [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) (single-agent default), [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md) (Context7 MCP for external — orthogonal), [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) (LLM evaluation sources — orthogonal), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) (citation source quality — companion: this AgDR closes forced-retrieval, 0176 closes citation quality)
- [Anthropic — Define tools (tool_choice modes)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)
- [Anthropic — Extended thinking (documents `tool_choice: any` incompatibility)](https://platform.claude.com/docs/en/build-with-claude/extended-thinking)
- [Vectara Hallucination Leaderboard (HHEM-2.3)](https://github.com/vectara/hallucination-leaderboard) — measurement baseline
- [Chroma Research — Context Rot](https://research.trychroma.com/context-rot)
- [Google Research — FACTS Grounding arXiv:2501.03200](https://arxiv.org/abs/2501.03200) (Jacovi/Wang/Alberti et al., Google Research)
- [Measuring Sycophancy of Language Models in Multi-turn Dialogues, arXiv:2505.23840](https://arxiv.org/html/2505.23840v4)
- [METR — Measuring the Impact of Early-2025 AI on Experienced OSS Developer Productivity](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)
- [GitHub — Upstash Context7](https://github.com/upstash/context7) — external-docs MCP reference, already adopted via [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md)
- Memory references: [feedback_methodology_agdr_for_fast_changing_landscapes](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_methodology_agdr_for_fast_changing_landscapes.md), [feedback_verify_subagent_findings](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_verify_subagent_findings.md), [feedback_no_overformalization](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_no_overformalization.md) — motivates scope reduction
