---
id: AgDR-0158
timestamp: 2026-05-13T15:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-13
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/AGENTS.md
    sha256: 79671ee0a3af25ec5c0bd9048c6c91a048bb38620945ae78b9aa608b6b96d433
---

# `AGENTS.md` as the canonical agent-config entrypoint

> In the context of a paved-road using multiple AI agents needing a canonical config entrypoint, where AGENTS.md is the emerging convention recognized by OpenCode + Aider + Copilot Workspace, I decided AGENTS.md as agent-config entrypoint with a CLAUDE.md pointer alias, to achieve cross-agent recognition, accepting convention is still emerging.

## Context

- The paved road treats OpenCode AND Claude Code as dual first-class agents per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), so no rule format above the orchestrator layer may be locked to a single vendor. Adopting `CLAUDE.md` as the primary input would lock the convention to one agent and break the dual-first-class premise the moment a consumer runs the other agent.
- `AGENTS.md` emerged from a 2025 collaboration across OpenAI Codex, Amp (Sourcegraph), Google Jules, Cursor and Factory, and is now stewarded by the **Agentic AI Foundation under the Linux Foundation** per <https://agents.md/>. The spec is minimal Markdown with no required fields and nearest-in-hierarchy precedence.
- OpenCode reads `AGENTS.md` natively per <https://opencode.ai/docs/rules/>: upward traversal from the current directory for `AGENTS.md` (and `CLAUDE.md` as a fallback), then `~/.config/opencode/AGENTS.md`, then `~/.claude/CLAUDE.md`. The `instructions` array in `opencode.json` can declare additional files (globs + remote URLs with a 5-second fetch timeout).
- The paved road already canonises operational artefacts in tool-native files (e.g., [AgDR-0007](AgDR-0007-paved-road-lockfile-format-canonical-schema.md) for the lockfile, `package.json` for [AgDR-0082](AgDR-0082-clack-prompts-as-interactive-cli-prompts-library.md)). The same logic applies here: portable prose in `AGENTS.md`, OpenCode-internal config in `opencode.json` and `.opencode/`.
- The ETH Zurich empirical study ([arXiv:2602.11988](https://arxiv.org/abs/2602.11988)) shows that AGENTS.md misuse degrades agent performance: LLM-generated context files produce a marginal **−3% success rate / +20% cost**, and even human-written files only help when limited to **"non-inferable details, such as highly specific tooling or custom build commands."** This empirical evidence informs the **content discipline** that a follow-up AgDR (B in the Phase I.F.5 cluster) will codify; the present AgDR governs **format and location only**.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Agent-config entrypoint conventions evaluated before adopting AGENTS.md as canonical:

- **AGENTS.md** (<https://agents.md/>) — emerging convention; OpenCode, Aider, GitHub Copilot Workspace all read it; chosen.
- **CLAUDE.md** (<https://docs.claude.com/en/docs/claude-code/memory>) — Anthropic-specific; Claude-Code-only; superset of AGENTS.md ergonomics but vendor-tied.
- **.cursorrules / .cursor/rules** (<https://docs.cursor.com/context/rules>) — Cursor-specific; fragmented from agnostic-agent ecosystem.
- **.github/copilot-instructions.md** (<https://docs.github.com/en/copilot/customizing-copilot/adding-custom-instructions-for-github-copilot>) — GitHub-Copilot-specific; same fragmentation.
- **OpenCode AGENTS.md spec** (<https://opencode.ai/docs/agents>) — implementation reference for the AGENTS.md format we adopt.

Verdict: AGENTS.md is the only convention that multiple agents recognise (OpenCode, Aider, Copilot Workspace, Cursor via plugin); the paved-road authors it with a CLAUDE.md alias-pointer for Claude-Code compatibility.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **`AGENTS.md` (LF-stewarded standard) + `opencode.json` + `.opencode/`** | Portable across 9+ native readers (OpenCode, Codex, Cursor, Windsurf, Copilot, Junie, Factory, Jules, Ona); LF Foundation stewardship; OpenCode `/init` generates it natively; self-reported ~60k OSS adopters per <https://agents.md/>; complements rather than replaces tool-native config | Not yet native in Claude Code, Aider, Cline (workarounds documented per their respective issues / docs); empirical misuse can degrade performance (ETH 2602.11988) — addressed by follow-up authoring-discipline AgDR |
| Bespoke `paved-road-rules.md` | Full control over format; no ecosystem coupling | Zero adopter signal, contradicts [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring-choice discipline) and [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md); forces every consumer agent to learn a paved-road-only format |
| `opencode.json` only (no portable layer) | One file fewer; OpenCode-native | Locks the rule layer to OpenCode at the file-format level, directly contradicting [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)'s provider-agnostic posture; impossible to share the same rules with a non-OpenCode CI tool without re-authoring |
| `CLAUDE.md` as primary | Mature ecosystem; well-documented authoring guidance from Anthropic memory docs | Anthropic-coupled file convention; contradicts [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)'s dual-first-class goal (no agent-vendor lock-in); CLAUDE.md is a *fallback* in OpenCode's resolution order, not a primary input |
| `.opencode/` directory only (no top-level rule file) | Maximally expressive for OpenCode-internal features | Not portable to other orchestrators; mixes prose rules with operational config; loses the LF-standardisation alignment signal |

## Decision

Adopted because the Y-statement above identifies this as the minimum-sufficient set per the sourced evidence (LF Agentic AI Foundation stewardship + 9 native readers + OpenCode resolution order).

Chosen: **`AGENTS.md` at the project root**, generated by `spr init` and verified by `spr verify`, complemented by:

- `opencode.json` — OpenCode-internal config (`model`, `small_model`, `agent.*`, `permission`, `instructions`, `plugin`) governed by the AI-agent cluster AgDRs ([AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) permissions, [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) budget guardrails, [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) sub-agents).
- `.opencode/` — sub-agents (`.opencode/agents/*.md`), plugins, commands, modes, governed by [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) and the sub-agent usage policy ([AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md)).

**Documented precedence order** (matches OpenCode native resolution per <https://opencode.ai/docs/rules/>):

1. Local `AGENTS.md` (upward traversal from current working directory).
2. Local `CLAUDE.md` (legacy fallback when `AGENTS.md` absent — kept for cross-tool compatibility, NOT recommended as a primary).
3. Global `~/.config/opencode/AGENTS.md` (per-developer preferences).
4. Global `~/.claude/CLAUDE.md` (Claude Code legacy fallback; the paved road recommends disabling this in `opencode.json` to avoid stale-rule shadowing).

## Consequences

- **All future paved-road consumer projects ship with an `AGENTS.md` at root**, scaffolded by the CLI `init` command. Adding it post-hoc to existing repos is a one-line `spr sync` operation.
- **Future orchestrator swap (OpenCode → Codex → Cursor → Windsurf → Copilot) is a config swap, not a content migration**: the rule file is identical, only the tooling around it changes. This concretely fulfils [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)'s provider-agnostic promise at the rule-file layer.
- **Claude Code users on developer machines remain on `CLAUDE.md` shims or `@imports` until upstream issue [#6235](https://github.com/anthropics/claude-code/issues/6235) closes.** This is acceptable per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) — Claude Code is a first-class agent whose native `AGENTS.md` support is pending upstream; the shim bridges that gap without demoting it.
- **Aider users need `--conventions-file AGENTS.md` wired in `.aider.conf.yml`** if Aider is used locally (it is not paved-road-primary). The Aider runbook fragment carries this one-liner.
- **Stale-rule shadowing risk**: a developer with an old `~/.claude/CLAUDE.md` may see obsolete rules merged with project rules. Mitigation: the paved-road `opencode.json` template explicitly disables the `~/.claude/CLAUDE.md` fallback; the documentation runbook reminds developers to clear or align their global file.
- **The ETH Zurich finding ([arXiv:2602.11988](https://arxiv.org/abs/2602.11988)) constrains future content**: the follow-up authoring-discipline AgDR (B in the Phase I.F.5 cluster) will codify "non-inferable details only", line-count budgets, and the prohibition on architecture/overview prose that the empirical study showed are net-negative.

### Trip wires

- **Reopen** if `AGENTS.md` is deprecated or substantially superseded by a different LF-stewarded format (unlikely on the 12–24 month horizon given current adoption velocity).
- **Reopen** if OpenCode itself drops native `AGENTS.md` reading (would force a re-pick alongside [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)).
- **Reopen** if a fundamentally better universal format ships from a comparable steward (W3C, IETF, OpenSSF) with first-class agent-vendor adoption.

### Token budget

McKinley innovation tokens spent: **0**. Adopting a standard backed by the Linux Foundation and natively supported by nine major agent vendors (OpenCode, Codex, Cursor, Windsurf, Copilot, Junie, Factory, Jules, Ona) is the textbook *boring* choice — same posture as adopting RFC-defined formats elsewhere in the paved road.

## Baseline & Deviations

**Baseline:** [AGENTS.md specification site](https://agents.md/) + [spec repository](https://github.com/agentsmd/agents.md) — **Accessed:** 2026-05-13
**Archived:** https://web.archive.org/web/20260515100543/https://agents.md/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- File name `AGENTS.md` at the project root with nearest-in-hierarchy precedence — matches spec ("nearest AGENTS.md file takes precedence in directory hierarchies") and matches OpenCode resolution per <https://opencode.ai/docs/rules/>.
- Standard Markdown body, no required schema or front-matter — matches spec ("standard Markdown... no required fields").
- Complementary to tool-specific operational config (the paved road keeps OpenCode-native config in `opencode.json` and `.opencode/`) — matches spec's positioning as a non-exclusive layer alongside vendor configs.

## Artifacts

- [templates/AGENTS.md](../../templates/AGENTS.md) — canonical paved-road `AGENTS.md` scaffold (Tier-1 verification artefact).
- AGENTS.md specification: <https://agents.md/>
- AGENTS.md spec repository: <https://github.com/agentsmd/agents.md>
- OpenCode rules documentation: <https://opencode.ai/docs/rules/>
- OpenCode `/init` command (generates `AGENTS.md` at first run): <https://opencode.ai/docs/config/>
- GitHub Copilot coding agent native support changelog: <https://github.blog/changelog/2025-08-28-copilot-coding-agent-now-supports-agents-md-custom-instructions/>
- Cursor rules documentation (native `AGENTS.md` + `.cursor/rules`): <https://cursor.com/docs/rules>
- Windsurf `AGENTS.md` documentation: <https://docs.windsurf.com/windsurf/cascade/agents-md>
- OpenAI Codex CLI guidance: <https://developers.openai.com/codex/guides/agents-md>
- Claude Code open issues tracking AGENTS.md support: <https://github.com/anthropics/claude-code/issues/6235> and <https://github.com/anthropics/claude-code/issues/34235>
- ETH Zurich empirical study (informs the authoring-discipline follow-up AgDR): <https://arxiv.org/abs/2602.11988>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (paved-road agent), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring-choice discipline), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) (baseline alignment).
