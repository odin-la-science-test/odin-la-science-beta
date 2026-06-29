---
id: AgDR-0157
timestamp: 2026-05-05T13:45:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: modern
boring_exception_reason: "Dual-primary is not the 'one incumbent' boring pick. OpenCode (147k★, 6.5M devs) and Claude Code (Anthropic, dominant satisfaction) are BOTH 2026 mature options on different axes (OSS+multi-provider vs Max-plan-economics+polished). Phase B (2026-05-28) proved the adapter cost of supporting both is near-zero via `spr mirror-agents`; refusing to choose one removes the consumer lock-in risk."
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-28
user_validated_by: Gabriel
revised_date: 2026-05-28
revised_reason: "Original 2026-05-05 decision priced neither Anthropic's Max-plan economics nor opencode's documented prohibition on Claude Pro/Max OAuth. Phase B implementation (`spr mirror-agents`) materially lowered the cost of running both agents first-class. Rewrite-in-place per AgDR-0159 build-phase convention."
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/opencode-as-primary-ai-coding-agent.md
---

# OpenCode AND Claude Code as dual first-class agents

> In the context of consumers with divergent inference economics (Max plan vs pay-per-token), I decided **OpenCode AND Claude Code as dual first-class agents**, to achieve no agent-vendor lock-in, accepting one adapter (`spr mirror-agents`) keeping both surfaces in sync.

## Context

- The original 2026-05-05 decision picked **OpenCode primary** for provider-agnosticism, MIT license, multi-vendor model routing, and 4.5× star velocity. Those grounds still hold for consumers without Anthropic-specific economics.
- **Two material inputs were missing from the original analysis:**
  - **Max plan economics**: Anthropic Max (announced as starting from $100/month flat per [claude.com/pricing](https://claude.com/pricing), with 5-20× Pro usage) effectively gives unlimited Opus 4.7 access for heavy daily Claude Code use. The same usage routed through OpenCode → LiteLLM → Anthropic API at pay-per-token (~$15 / $75 per M tokens) easily exceeds $1000-2000/month. For a consumer whose developer holds a Max subscription, OpenCode is materially more expensive at identical model + identical workload.
  - **OpenCode explicitly forbids Claude Pro/Max OAuth.** Verbatim [opencode.ai/docs/providers](https://opencode.ai/docs/providers/): _"There are plugins that allow you to use your Claude Pro/Max models with OpenCode. Anthropic explicitly prohibits this. Previous versions of OpenCode came bundled with these plugins but that is no longer the case as of 1.3.0."_ So the hoped-for "OpenCode + Max economics" path is closed by Anthropic's terms.
- **Claude Code's 2026 feature set materially closed the OpenCode lead claimed in original 0157.** Per [code.claude.com/docs](https://code.claude.com/docs):
  - **Remote Control** ([/remote-control](https://code.claude.com/docs/en/remote-control)): drive a local session from `claude.ai/code` web or the Claude iOS/Android app; survives PC sleep / network drop; built-in mobile push.
  - **Auto-memory** (v2.1.59+, per [/memory](https://code.claude.com/docs/en/memory)): per-project learnings written by Claude itself, persistent across sessions.
  - **`--spawn=worktree` server mode** ([/remote-control](https://code.claude.com/docs/en/remote-control)): N on-demand sessions in isolated worktrees, single process.
  - **Mobile push** ("Push when Claude decides", v2.1.110+): notifications to phone without self-hosting.
  - **Hooks**: `PreToolUse`, `Stop`, `Notification` (with `permission_prompt` / `idle_prompt` matchers), `StopFailure`, `InstructionsLoaded`, etc.
- **AGENTS.md still requires the alias bridge for CC.** Per [code.claude.com/docs/en/memory](https://code.claude.com/docs/en/memory) verbatim: _"Claude Code reads `CLAUDE.md`, not `AGENTS.md`."_ The documented bridge is a 1-line `@AGENTS.md` import in `CLAUDE.md` (or a symlink). OpenCode reads AGENTS.md natively. This makes OpenCode cleaner on the canonical-instructions axis but the bridge is mechanical and works.
- **Phase B implementation (2026-05-28) built `spr mirror-agents`** to materialize the consumer's `.claude/{commands,skills,hooks,settings.json}` from the canonical `.opencode/*` source, with frontmatter sanitisation. Wired as a post-step of `spr init` and `spr sync`. Marginal ongoing maintenance cost for dual-agent support ≈ 0.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

AI coding agents evaluated, **revised state in 2026-05**:

- **OpenCode** ([opencode.ai](https://opencode.ai/)) — OSS MIT, multi-provider (Anthropic / OpenAI / Bedrock / LiteLLM, 75+ via Models.dev), TUI-first, MCP-native, native plan/exec orchestration. **Chosen (first-class).**
- **Claude Code** ([code.claude.com](https://code.claude.com)) — Anthropic-only inference but with Max plan flat economics; Remote Control + `--spawn=worktree` + auto-memory + mobile push + native hooks; closed source. **Chosen (first-class).**
- **Aider** ([aider.chat](https://aider.chat)) — OSS, CLI-only; pair-programming model; lighter agent-orchestration.
- **Cursor** ([cursor.com](https://cursor.com)) — IDE fork; proprietary; off scope (terminal-native paved road).
- **Cline CLI 2.0** — native sub-agents; lighter plan/exec story than OpenCode.
- **Codex CLI (OpenAI)** — OpenAI-only; same vendor-lock-in problem on a different vendor.
- **GitHub Copilot Workspace** — GitHub-only; preview.

Verdict: OpenCode and Claude Code are the two terminal-native agents that combine maturity + active 2026 development + complementary economics. Dual-primary is the only stance that doesn't penalise either consumer profile.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Single primary OpenCode (original 0157) | Provider-agnostic; MIT; multi-vendor routing; one tested surface | Max-plan consumers materially overpay; opencode forbids Max OAuth bypass; CC tooling closed parity gap in 2026 |
| Single primary Claude Code | Max-plan economics flat; polished mobile/web Remote Control UX; native hooks | Single-vendor lock-in on inference; pay-per-token for non-Max consumers; CC requires CLAUDE.md alias for AGENTS.md |
| **Dual-primary, consumer chooses (this rewrite)** | Each consumer picks per economics + per stack; spr mirror-agents reduces support cost to near-zero; opencode and CC artefact surfaces stay in lockstep | One adapter to maintain; consumers must declare `$AI_AGENT` (low burden) |
| Per-task split (CC for some tasks, OpenCode for others) | "Best tool per task" | Doubles cognitive load; loses cross-task continuity; no clear gain over picking per consumer |
| Wait for ACP / a-2-a unified standard | Future-proof | Speculative; AgDR-0159 _prioritise mechanical_ rule rejects deferral when the mechanism exists today |

## Decision

Chosen: **dual first-class** (OpenCode AND Claude Code), because (1) **Max-plan economics changed the calculus** for any consumer whose developer holds an Anthropic subscription — penalising them by forcing OpenCode + pay-per-token is paved-road malpractice when the original 0157 economic premise (uniform pay-per-token) no longer holds for a meaningful share of consumers; (2) **opencode forbids Max OAuth bypass** ("Anthropic explicitly prohibits this", verbatim) so the dream "OpenCode + Max" route is closed by upstream rule; (3) **CC's 2026 feature set materially closed the original OpenCode lead** on tooling polish (Remote Control + native worktree spawn + auto-memory + mobile push + hooks were all OpenCode-side advantages in 2026-05 — now parity or favourable to CC); (4) **`spr mirror-agents` reduced the adapter cost to ~0** (Phase B 2026-05-28: one tested function, called in `spr init` and `spr sync` post-step) so refusing the dual-primary stance saves no engineering and only adds consumer friction; (5) **AgDR-0158 (AGENTS.md canonical)** is unaffected — the bridge to CC is a 1-line `@AGENTS.md` import in `CLAUDE.md`. Consumer project declares `AI_AGENT=opencode|claude-code` in its `spr-pilot.env` (or equivalent); systemd-user template (AgDR-0169 revised) dispatches accordingly.

## Consequences

- **Each consumer project ships both agent surfaces by default**: `.opencode/{commands,skills,plugins}` canonical, `.claude/{commands,skills,hooks,settings.json}` derived. The derivation is invoked automatically as the post-step of `spr init` and `spr sync` (no consumer command).
- **AgDR-0158 (AGENTS.md canonical)** remains valid: a 1-line `@AGENTS.md` import in `CLAUDE.md` bridges to CC; OpenCode reads AGENTS.md natively.
- **AgDR-0169 (parallel agent isolation, revised in Phase B)** dispatches on `$AI_AGENT` from a systemd-user template (`spr-session@<slug>.service`); no agent-specific recipe.
- **AgDR-0170 (ntfy push)** revised to mirror its observable behaviour on both agents: OpenCode plugin `ntfy-notify.ts` on opencode side; CC hooks (`Notification` matchers `permission_prompt`/`idle_prompt` + `StopFailure`) on CC side, generated by `spr mirror-agents`.
- **AgDR-0171 (remote piloting)** revised to dispatch by agent: `opencode serve --port 4096` for opencode, `claude remote-control --spawn=session --name=<slug>` for CC. Both wrapped in the same `just work` recipe.
- **Model orchestration unchanged**: AgDR-0173 remains the single source of truth for plan/exec model picks. Each agent reaches the chosen models via its provider config (opencode → LiteLLM → Anthropic/OpenRouter ; CC → Max plan OAuth direct).
- **Provenance preserved**: the `agent: claude-code` frontmatter on AgDRs 0001-0042 (and any future CC-authored entries) is kept truthful; new AgDRs use `agent:` matching whichever agent authored them. This is a recording metadata, not a recommendation.
- **Tool polish bias to CC for mobile-first ops**, opencode for self-host / multi-vendor — but both work for both. The decision is the consumer's, not the paved road's.

### Trip-wires

- **Re-pick single primary toward CC** if Anthropic ships a publicly-supported OpenCode provider for Claude OAuth (lifts the prohibition), making "OpenCode + Max" a legitimate path that subsumes the dual stance.
- **Re-pick single primary toward OpenCode** if Anthropic drops or materially neuters the Max plan (e.g. tightens to per-message metering at sub-Pro pricing), removing the economics-driven rationale for keeping CC.
- **Re-pick single primary toward a third agent** if ACP (Agent Coding Protocol) becomes adopt-class on the ThoughtWorks Radar AND the third agent is materially better than both incumbents on the cost+features+lock-in matrix.

## Baseline & Deviations

**Baseline:** [OpenCode docs (opencode.ai)](https://opencode.ai/docs/) + [Claude Code docs (code.claude.com)](https://code.claude.com/docs) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528155500/https://opencode.ai/docs/
**SourceTier:** vendor-docs
**Alignment:** Partial — both vendors describe themselves as THE choice; this AgDR's deviation is to refuse the binary and ship both as first-class.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Agent choice | Each vendor positions itself as the primary | **Dual-primary, consumer picks `$AI_AGENT`** | Original 0157 single-primary rationale rests on uniform pay-per-token economics; Max plan + opencode-Max-prohibition invalidate that uniformity for a material share of consumers |
| Artefact surface | Each vendor expects its native format only | **Single canonical (`.opencode/*`), derived sibling (`.claude/*`) via `spr mirror-agents`** | Phase B (2026-05-28) proved the adapter is ~150 LOC, called automatically by spr init/sync; consumer-side support cost ≈ 0 |
| Model orchestration | (per AgDR-0173, unchanged) | (per AgDR-0173, unchanged) | Models are orthogonal to the agent choice |

## Artifacts

- This AgDR (rewritten in-place 2026-05-28 per AgDR-0159 build-phase convention)
- [AgDR-0158 AGENTS.md canonical](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md)
- [AgDR-0168 session continuity](AgDR-0168-long-running-agent-session-continuity.md) (also Phase B revised)
- [AgDR-0169 parallel agent isolation](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md) (also Phase B revised)
- [AgDR-0170 ntfy push](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md) (also Phase B revised)
- [AgDR-0171 remote piloting](AgDR-0171-opencode-serve-remote-piloting-runbook.md) (also Phase B revised)
- spr commands: `mirror-agents`, `init`, `sync` (the dual-surface materialiser + its wiring)
- OpenCode: <https://opencode.ai>
- Claude Code: <https://code.claude.com>
- Anthropic Max plan: <https://claude.com/pricing>
- OpenCode prohibition on Claude Pro/Max OAuth (verbatim): <https://opencode.ai/docs/providers/>
- Claude Code Remote Control: <https://code.claude.com/docs/en/remote-control>
- Claude Code memory + AGENTS.md state: <https://code.claude.com/docs/en/memory>
- Claude Code hooks: <https://code.claude.com/docs/en/hooks>
- Benchmark sources (unchanged from original): per AgDR-0173 decision log
- Cross-references: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0019](AgDR-0019-pnpm-as-package-manager.md), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md), [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md)
