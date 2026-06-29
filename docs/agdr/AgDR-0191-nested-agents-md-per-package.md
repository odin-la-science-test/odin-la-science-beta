---
id: AgDR-0191
timestamp: 2026-05-17T18:15:00Z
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
    script: scripts/fitness/run-agents-md-authoring-discipline.ts
---

# Nested `AGENTS.md` per package via `opencode.json` `instructions` glob — path-locality of agent rules without conditional-loading benefit until OpenCode catches up

> In the context of an OpenCode paved-road where root `AGENTS.md` cannot exceed 200 lines, I decided **nested `AGENTS.md` per package loaded via `opencode.json` `instructions[]` glob**, to achieve rule locality near code and forward-compat with vendor path-scoping, accepting all nested files load fully under current OpenCode (no token saving until OpenCode ships path-scoping).

## Context

- The paved-road agent-config entrypoint is `AGENTS.md` per [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md), with authoring discipline ≤200 lines per [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md). The corpus has crossed 190 AgDRs; non-inferable domain-specific facts (e.g. auth flow constraints linking [AgDR-0185](AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md), [AgDR-0184](AgDR-0184-hibp-password-breach-check-on-registration-and-reset.md), [AgDR-0188](AgDR-0188-email-verification-and-password-reset-via-tokenized-urls.md)) accumulate faster than the root file can absorb without breaching the ceiling.
- The user-stated problem: when an agent modifies a file, **nothing currently associates that file with the AgDRs governing its domain**. [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) forces `Grep docs/agdr/` for *architectural* questions, but a routine edit of an existing TOTP controller is not framed as architectural and may bypass the forced-retrieval gate.
- Three independent vendors converge on a **path-scoped rule activation** mechanism for exactly this problem:
  - **Claude Code** memory docs (<https://code.claude.com/docs/en/memory>): `.claude/rules/*.md` with YAML `paths:` frontmatter glob; nested `CLAUDE.md` files in subdirectories "load on demand when Claude reads files in those directories"; explicit "target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence. If your instructions are growing large, use path-scoped rules".
  - **Cursor** rules (<https://cursor.com/docs/rules>): `globs:` frontmatter + `alwaysApply: false` → "Auto-attached when a matching file is in context"; recommended max 500 lines per rule.
  - **AGENTS.md spec** (<https://agents.md/>): "Place another AGENTS.md inside each package. Agents automatically read the nearest file in the directory tree, so the closest one takes precedence and every subproject can ship tailored instructions. For example, at time of writing the main OpenAI repo has 88 AGENTS.md files."
- **OpenCode is the laggard** (verified at <https://opencode.ai/docs/rules/>): no frontmatter glob support, **no auto-load of nested AGENTS.md on file read** — but the `instructions[]` field in `opencode.json` accepts glob patterns and "All matched files combine with your AGENTS.md files into a single instruction context". Convention-compatible loading is available; conditional activation is not.
- The mechanism aligns with the cold/hot memory tiering pattern documented in arXiv:2602.20478 ("Codified Context: Infrastructure for AI Agents in a Complex Codebase", Vasilopoulos, Feb 2026) — though the specific architectural claims of that paper require fuller verification beyond its abstract before being load-bearing here; cited as directional appui only, not primary baseline.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **(i) Nested `AGENTS.md` per package + `opencode.json` `instructions: ["**/AGENTS.md"]` glob (chosen)** | Convention matches `agents.md` spec (OpenAI 88-file repo precedent); each domain ships its own rules near its code; portable to Claude Code / Cursor / Windsurf which auto-scope; respects existing [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) discipline per-file; forward-compatible — when OpenCode ships path-scoping, the same files become conditionally loaded; zero new tooling | OpenCode loads **all** matched files into one context today — no token saving; risk of double-loading the root `AGENTS.md` if the glob is unscoped (mitigated by writing the glob as `*/**/AGENTS.md` or vendor-specific dedup verified) |
| (ii) Defer entirely until OpenCode supports path-scoping | Zero churn now; minimal commitment | Root `AGENTS.md` ceiling pressure continues unmitigated; no organizational benefit captured |
| (iii) Adopt `.claude/rules/*.md` with `paths:` frontmatter in parallel | Immediate token efficiency on Claude Code | OpenCode (primary per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) ignores the frontmatter; maintains two rule mechanisms in parallel; contradicts [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) (single canonical entrypoint) |
| (iv) Stuff all domain rules into root `AGENTS.md` | One file to read | Breaches [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) 200-line ceiling; ETH arXiv:2602.11988 shows large context files degrade success rate; Anthropic memory doc explicitly counsels against it |
| (v) Build wrapper that pre-filters rules before passing to OpenCode | Path-scoping today | Over-engineered; substantial build cost; locks the paved road to a custom shim; contradicts boring-choice discipline ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)) |

## Decision

Adopted **(i)** because the Y-statement identifies three independent canonical vendors converging on path-scoped rule activation as the boring 2026 default for context locality, the `agents.md` spec explicitly documents the nested-files mechanism with a named production reference (OpenAI 88-file repo), and `opencode.json` `instructions[]` glob is the minimum-cost compatibility shim that captures the organizational benefit today while remaining forward-compatible the day OpenCode ships native path-scoping.

Concrete shape:

- Each package / scene / feature MAY ship its own `AGENTS.md` (e.g. `apps/web/src/auth/AGENTS.md`, `backend/billing/AGENTS.md`) when it has **non-inferable domain-specific facts** that meet [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) discipline (≤200 lines, non-inferable only, specific not vague, reference don't copy).
- `templates/opencode.json` gains `"**/AGENTS.md"` in its `instructions` array (or a more precise scope — see Consequences) so OpenCode loads nested files.
- The root `AGENTS.md` remains the canonical entrypoint per [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) and stays cross-cutting; domain rules move down the tree.
- The fitness function from [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) ([scripts/fitness/run-agents-md-authoring-discipline.ts](../../scripts/fitness/run-agents-md-authoring-discipline.ts)) is extended to glob all `**/AGENTS.md` and apply the same per-file checks.

## Consequences

- **`templates/opencode.json` update**: `instructions` array gains `"*/AGENTS.md"` + `"*/**/AGENTS.md"` (two explicit patterns covering one-level and deeper subdirectories respectively; root `AGENTS.md` is loaded natively by OpenCode upward traversal and is intentionally NOT matched by these globs to avoid double-load). The single-pattern alternative `"**/AGENTS.md"` was rejected because it matches root in Node-glob and minimatch semantics — explicit pair leaves no ambiguity across glob implementations.
- **Fitness function extension**: [scripts/fitness/run-agents-md-authoring-discipline.ts](../../scripts/fitness/run-agents-md-authoring-discipline.ts) extended to glob all `AGENTS.md` in the target project (default pattern `**/AGENTS.md` excluding `node_modules`, `.git`, `dist`, `build`, `.next`, `.turbo`, `coverage`, `.cache`; configurable via `AGENTS_MD_GLOB` env var) and apply [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) mechanical rules 1–4 per file independently. The original `AGENTS_MD` single-file env var is retained for backward compatibility. Author checklist rules 5–10 remain reviewer-applied per file via [fragments/checklists/agents-md-authoring-discipline.md](../../fragments/checklists/agents-md-authoring-discipline.md).
- **Convention enforced via [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md)** rule 10 (AI-specific only) and rule 5 (non-inferable only): nested `AGENTS.md` MUST contain only domain-specific non-inferable facts. Generic engineering rules continue to live in AgDRs, not in `AGENTS.md` files at any depth.
- **OpenCode-laggard caveat explicit**: today OpenCode loads ALL matched files into one context (no token saving vs. stuffing root). The benefit captured is **organizational** (rules live near the code they describe; PR diffs co-locate code and rule changes; package authors own their `AGENTS.md`). Token savings arrive when OpenCode ships path-scoped activation OR when the paved road switches primary agent.
- **Forward-compatibility**: if a future paved-road consumer adopts Claude Code or Cursor as a secondary agent for specific workflows, the same nested `AGENTS.md` files are auto-scoped natively without any rewriting.
- **Stale-rule shadowing risk** (analogous to [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) home-directory case): a nested `AGENTS.md` that drifts from its package's code shadows it without alarm. Mitigation: the [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) mechanical checks fire on every commit touching any matched file; consumers running `spr verify` get the per-file size warnings.
- **Migration path if superseded**: revert the `templates/opencode.json` `instructions` entry (one config edit), move or delete the nested `AGENTS.md` files (rules now back in the root or back in AgDRs). No code to remove, no infra to dismantle.

### Trip wires / re-evaluation triggers

- **Reopen** when OpenCode release notes mention path-scoped rules (frontmatter glob or per-directory conditional load) → upgrade the consequence section to enable the conditional-loading benefit.
- **Reopen** if `AGENTS.md` files in subdirectories produce measurable agent confusion or rule conflicts (PR review feedback signal). ThoughtWorks Tech Radar Vol 34 places "Agent Instruction Bloat" in **Caution**, warning that context files "tend to accumulate over time... requiring active human curation to prevent degradation" — the maintenance discipline that addresses this failure mode is the subject of a companion AgDR ([AgDR-0192](AgDR-0192-agents-md-maintenance-discipline.md)).
- **Reopen** when total `AGENTS.md` files in a consumer repo exceed ~30 (OpenAI's 88-file repo is named-precedent but past that point organizational coherence may erode) — at that scale, the question becomes whether to introduce a CODEOWNERS-style index of which rule files live where.
- **Reopen** if a fundamentally better path-locality mechanism ships (e.g. agents.md spec v2 introduces a manifest field, or Linux Foundation Agentic AI Foundation publishes a successor convention).

### Token budget

McKinley innovation tokens spent: **0**. The mechanism is documented in the `agents.md` spec, implemented by three independent vendors (Claude Code, Cursor, Windsurf), referenced by a named production case (OpenAI 88-file repo), and compatibility-loaded via OpenCode's already-shipped `instructions[]` field — textbook boring choice.

## Baseline & Deviations

**Baseline:** [AGENTS.md specification — nested files / nearest-precedence section](https://agents.md/) — **Accessed:** 2026-05-17
**Archived:** https://web.archive.org/web/20260517181034/https://agents.md/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|---|---|---|---|
| Activation mechanism | "Agents automatically read the nearest file in the directory tree, so the closest one takes precedence" (auto-scoped per file read) | OpenCode loads **all** matched `**/AGENTS.md` files into a single context via `opencode.json` `instructions[]` glob (no per-file conditional activation) | OpenCode (paved-road primary per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) does not implement the spec's auto-scoping. The `instructions[]` glob is the compatibility shim that captures the **organizational** convention of the spec (rules live near code) while OpenCode's actual loading remains flat. Forward-compatible: when OpenCode ships native path-scoping, no rule-file changes are needed. |

## Artifacts

- [templates/opencode.json](../../templates/opencode.json) — canonical paved-road OpenCode config; the `instructions` array gains a glob entry to load nested `AGENTS.md` files (exact pattern documented in implementing PR).
- [scripts/fitness/run-agents-md-authoring-discipline.ts](../../scripts/fitness/run-agents-md-authoring-discipline.ts) — Tier-2 fitness function from [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), extended by this AgDR's implementing PR to glob all `**/AGENTS.md` and apply per-file checks.
- AGENTS.md specification (nested-files / nearest-precedence mechanism): <https://agents.md/>
- AGENTS.md spec repository: <https://github.com/agentsmd/agents.md>
- OpenCode rules documentation (`instructions[]` glob behavior, no path-scoping): <https://opencode.ai/docs/rules/>
- Anthropic Claude Code memory documentation (path-scoped `.claude/rules/*.md` with `paths:` frontmatter, nested `CLAUDE.md` auto-load, 200-line guidance): <https://code.claude.com/docs/en/memory>
- Cursor rules documentation (`globs:` + `alwaysApply: false`, 500-line guidance): <https://cursor.com/docs/rules>
- Wayback snapshots of above sources (anti-link-rot per [AgDR-0176](AgDR-0176-citation-source-quality-extension.md)):
  - <https://web.archive.org/web/20260517181106/https://opencode.ai/docs/rules/>
  - <https://web.archive.org/web/20260517181202/https://code.claude.com/docs/en/memory>
  - <https://web.archive.org/web/20260517181338/https://cursor.com/docs/rules>
- arXiv:2602.20478 — "Codified Context: Infrastructure for AI Agents in a Complex Codebase" (Vasilopoulos, Feb 2026) — directional appui for cold/hot memory tiering pattern: <https://arxiv.org/abs/2602.20478>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (OpenCode primary), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) (AGENTS.md canonical), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) (authoring discipline, fitness function reused), [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (forced-retrieval gate this AgDR complements), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) (Archived: + SourceTier: discipline).
