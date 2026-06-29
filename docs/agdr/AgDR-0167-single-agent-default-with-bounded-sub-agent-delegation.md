---
id: AgDR-0167
timestamp: 2026-05-13T19:35:00Z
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
  - subject: template
    mechanism: hash-pin
    config: templates/opencode.json
    sha256: af6e76924e073fc425c8ea29af6517dff61290040a757b65e9c822534bdcc4e4
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-subagent-policy.ts
---

# Single-agent default with bounded sub-agent delegation; role-based team rejected

> In the context of an AI-agent paved-road where multi-agent role-based teams add coordination overhead without consistent quality gains, I decided to default to single-agent operation with bounded sub-agent delegation for specific tasks, to achieve simple coordination and predictable cost, accepting limited parallelism vs full role-based teams.

## Context

- This AgDR closes the Phase I.F.5 ten-AgDR cluster (A–J) and resolves the forward-reference from [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) (per-agent `steps` cap).
- Phase I.F.5 research findings (May 2026):
 - **Token cost**: agents = 4× tokens vs chat, multi-agent = 15× tokens vs chat (Anthropic verbatim, *How we built our multi-agent research system*). UIUC across 7 datasets + 6 models: 4–220× tokens for multi-agent vs single-agent.
 - **Coding-specific evidence**: Anthropic's same blog explicitly states *"most coding tasks involve fewer truly parallelisable tasks than research"* and that multi-agent value justifies the cost only when *"the value is high enough to pay for the increased performance"*.
 - **Production wisdom**: Microsoft Azure SRE verbatim *"fewer agents, broader tools, and on-demand knowledge replaced brittle routing and rigid boundaries"*. OpenHands at 77.6% SWE-bench Verified uses a minimal two-role split (CodeActAgent + BrowserAgent).
 - **Multi-agent failure taxonomy**: 14 failure modes across 1600+ traces (Cemri et al., [arXiv:2503.13657](https://arxiv.org/abs/2503.13657) MAST).
 - **Anthropic-documented legitimate patterns**: sub-agents with fresh context, cheap-model routing, context preservation — sourced verbatim from <https://code.claude.com/docs/en/sub-agents> and the Anthropic *effective context engineering* post.
- The AgDR-0159 double filter outcome:

 | Mitigation | Filter outcome |
 |---|---|
 | Mechanical cap on agent count | **Kept** — AI-specific, mechanically enforceable |
 | Mechanical frontmatter requirements (`steps`, `mode`, `description`, `model`) | **Kept** — AI-specific, mechanically enforceable, closes AgDR-0164 forward-ref |
 | Pattern-fit content judgement (research / cheap-routing / context-preservation) | **Kept as runbook** — AI-specific, NOT mechanisable (judgement) |
 | Behavioural complement (bound exploration; ask or delegate) | **Rejected — already in [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) rule 5** |
 | Permission-side gates (`task` tri-state, `external_directory`, `doom_loop`) | **Rejected — already in [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md)** |
 | Budget-side gates (compaction / tool_output / continue_loop_on_deny) | **Rejected — already in [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md)** |

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Single-agent default + bounded sub-agents for 3 patterns, ≤4 cap (chosen)** | Aligned with production wisdom (Microsoft Azure SRE, OpenHands minimal split, Anthropic-documented patterns); preserves three legitimate value cases; mechanically enforces count + frontmatter; rejects research-demo team patterns with explicit evidence | "Fits one of three patterns" check is content judgement (runbook + reviewer) — not fully mechanisable |
| Ship role-based team in `.opencode/agents/` (MetaGPT-style PM / Architect / Engineer / QA) | Maximum role specialisation; matches academic literature | 4–220× token overhead (UIUC); 39–70% sequential degradation (Google); 14 failure modes (Cemri MASFT); zero published SWE-bench Verified evidence beating single-agent; PwC/CrewAI vendor-attested only |
| Forbid sub-agents entirely | Maximum simplicity | Cuts off three documented Anthropic-recommended patterns; contradicts the native OpenCode sub-agent mechanism; loses the legitimate cheap-model-routing of [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) |
| No policy (let consumers add anything) | Maximum flexibility | Every consumer re-discovers the failure modes; squanders the research investment of R4 + R6 |
| Soft guidance only (AGENTS.md prose, no count cap) | Minimal friction | Violates [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 — count cap is mechanically enforceable, should be |

## Decision — concrete artefacts

Adopted because the Y-statement above identifies the convergence of production peers (OpenHands 77.6% SWE-bench with minimal split, Microsoft Azure SRE "fewer agents, broader tools") and the absence of evidence for role-based teams in SWE coding — the documented Anthropic three patterns are the only legitimate sub-agent uses.

### A. `templates/.opencode/agents/` ships empty

Contains only [`.gitkeep`](../../templates/.opencode/agents/.gitkeep) sentinel. No agents shipped by default. The OpenCode primary agent (default) is the paved-road primary.

### B. Hard cap: ≤ 4 sub-agents

Combined across `.opencode/agents/*.md` files and `agent.<name>` entries in `opencode.json`. Going beyond the cap requires either consolidation under *"fewer agents, broader tools"* or an AgDR refinement with explicit Y-statement of why the cap is insufficient.

### C. Three allowed patterns (content judgement)

Documented in detail in [`fragments/runbooks/sub-agent-pattern-fit.md`](../../fragments/runbooks/sub-agent-pattern-fit.md):

1. **Research / audit** (read-only, parallelisable, returns condensed summary).
2. **Cheap-model routing** (mechanical or low-cognition exec offloaded to cheaper model; the Plan-Opus / Exec-Kimi-or-DeepSeek of [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)).
3. **Context preservation** (fresh context window, returns condensed map, never raw dumps).

Rejected persona patterns: PM, Architect, Engineer-as-role, QA-as-role, CEO / CTO / Manager / Worker / Researcher (CrewAI taxonomy).

### D. Mandatory per-agent frontmatter (mechanical)

Each `.opencode/agents/*.md` MUST declare:

- `steps: <integer>` — closes the [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) forward-reference.
- `mode: subagent` — paved-road primary stays the OpenCode default; `mode: primary` triggers a soft warn.
- `description:` — must state which of the three patterns this agent serves.
- `model:` — explicit `<provider>/<id>` per [AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md).
- `pattern:` — exactly one of `research-parallel` | `cheap-exec` | `context-preserve` (mechanical declaration of which of the three patterns from section C this agent serves; the fitness function rejects any other value or absence). This **does not** absolve the reviewer of the content-judgement check (is the claimed pattern honest?) but turns the classification into a declarative trail rather than buried prose.

### E. Tier-2 fitness function

[`scripts/fitness/run-subagent-policy.ts`](../../scripts/fitness/run-subagent-policy.ts) — Node-based:

- Counts `.opencode/agents/*.md` + `agent.<name>` entries in `opencode.json`; hard fail if > 4.
- Validates required frontmatter fields on each agent file; hard fail if missing.
- Validates `pattern:` value ∈ `{research-parallel, cheap-exec, context-preserve}`; hard fail otherwise.
- Soft-warns if `mode: primary` is used (paved-road primary should be the OpenCode default).
- AIBOM/permission/budget cross-checks remain the concern of the dedicated fitness functions ([AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md), [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md), [AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md)).

## Consequences

- Consumer projects start with zero sub-agents and the OpenCode-default primary agent. Adding sub-agents requires both (i) a PR with the agent file, (ii) the runbook checklist completed by reviewer, (iii) the fitness function passing.
- [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) forward-reference (per-agent `steps` cap) is **closed**: any sub-agent added under this AgDR carries its own `steps` cap.
- [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) rule 5 (*bound exploration scope; ask or delegate*) is the behavioural complement at the agent's prompt layer. The mechanical complement is here.
- **MetaGPT, ChatDev, and CrewAI Manager-Worker-Researcher persona templates are explicitly rejected** as production patterns for B2B SaaS coding work pending future SWE-bench Verified evidence beating single-agent at comparable cost. The rejection is sourced (UIUC + Google + Cemri MASFT + Microsoft Azure SRE + OpenHands evidence) and is the trip wire for re-evaluation.
- **The Phase I.F.5 ten-AgDR cluster is complete** with this AgDR. AGENTS.md authoring (A/B), behavioural rules (D/E/G), tool permissions (F), budget (J), AIBOM/provenance (H), commit attribution (I), and sub-agent policy (C, here) all ship.

### Trip wires

- **Reopen** if a peer-reviewed SWE-bench Verified head-to-head shows a role-based multi-agent team beating single-agent at comparable cost.
- **Reopen** if Anthropic / OpenCode publishes a fourth legitimate sub-agent pattern beyond the three documented (research/audit, cheap-routing, context-preservation).
- **Reopen** if a published B2B SaaS production deployment of role-based teams reports independently verified metrics outperforming single-agent at our scale.
- **Reopen** if the hard cap of 4 proves materially limiting in real consumer projects after 6+ months of paved-road operation — re-evaluate with usage data, not a priori.

### Token budget

McKinley innovation tokens spent: **0**. Every choice is sourced — *"fewer agents, broader tools"* (Microsoft Azure SRE), the three allowed patterns (Anthropic verbatim), the count cap (MetaGPT/ChatDev as upper bound, capped below), the rejected personas (UIUC + Google + Cemri MASFT). The single-agent default mirrors OpenHands' production posture at 77.6% SWE-bench Verified.

## Baseline & Deviations

**Baseline:** [Anthropic Claude Code sub-agents docs](https://code.claude.com/docs/en/sub-agents) + [Anthropic effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) + [Anthropic multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) + [OpenCode agents documentation](https://opencode.ai/docs/agents/) — **Accessed:** 2026-05-13
**Archived:** https://web.archive.org/web/20260512145219/https://code.claude.com/docs/en/sub-agents
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- The three allowed patterns (research-with-fresh-context, cheap-model-routing, context-preservation) map verbatim to Anthropic's published sub-agent guidance.
- The OpenCode agent frontmatter fields (`description`, `mode`, `model`, `steps`) match the OpenCode schema documented at <https://opencode.ai/config.json>.
- The single-agent default posture matches OpenHands' production benchmark setup (77.6% SWE-bench Verified with a minimal two-role split, not a role team) — confirmed at <https://www.openhands.dev/blog/openhands-index>.

## Artifacts

- [templates/.opencode/agents/.gitkeep](../../templates/.opencode/agents/.gitkeep) — sentinel for the intentionally empty default
- [scripts/fitness/run-subagent-policy.ts](../../scripts/fitness/run-subagent-policy.ts) — Tier-2 fitness function (Node-based)
- [fragments/runbooks/sub-agent-pattern-fit.md](../../fragments/runbooks/sub-agent-pattern-fit.md) — pattern-fit content-judgement runbook
- Anthropic Claude Code sub-agents docs: <https://code.claude.com/docs/en/sub-agents>
- Anthropic *effective context engineering*: <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- Anthropic *How we built our multi-agent research system* (4x / 15x; research-not-coding caveat): <https://www.anthropic.com/engineering/multi-agent-research-system>
- OpenCode agents documentation: <https://opencode.ai/docs/agents/>
- OpenHands SWE-bench Verified 77.6% (minimal-split posture): <https://www.openhands.dev/blog/openhands-index>
- Microsoft Azure SRE *"fewer agents, broader tools"* via Augment guides: <https://www.augmentcode.com/guides/single-agent-vs-multi-agent-ai>
- Cemri et al., *Why Do Multi-Agent LLM Systems Fail?* (MAST): <https://arxiv.org/abs/2503.13657>
- UIUC token-overhead study (cited via Augment guides): <https://www.augmentcode.com/guides/single-agent-vs-multi-agent-ai>
- MetaGPT (rejected persona pattern): <https://arxiv.org/abs/2308.00352>
- ChatDev (rejected persona pattern): <https://arxiv.org/abs/2307.07924>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md), [AgDR-0161](AgDR-0161-adversarial-input-discipline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md), [AgDR-0163](AgDR-0163-ai-agent-secret-handling-rules.md), [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md), [AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md), [AgDR-0166](AgDR-0166-ai-generated-code-provenance.md).
