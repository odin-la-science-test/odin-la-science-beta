---
id: AgDR-0159
timestamp: 2026-05-13T15:55:00Z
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
    config: templates/AGENTS.md
    sha256: 79671ee0a3af25ec5c0bd9048c6c91a048bb38620945ae78b9aa608b6b96d433
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-agents-md-authoring-discipline.ts
---

# `AGENTS.md` authoring discipline: ≤200 lines, non-inferable-only, specific-not-vague

> In the context of a paved-road using AGENTS.md as canonical agent-config entrypoint, where unbounded AGENTS.md grows to thousands of lines and dilutes signal, I decided three authoring rules — under 200 lines, non-inferable-only, specific-not-vague — codified as a checklist, to achieve high-signal short AGENTS.md files across consumer projects, accepting authoring discipline depends on reviewer judgement.

## Context

- [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) adopted `AGENTS.md` but explicitly deferred content discipline to a follow-up — this AgDR.
- The ETH Zurich study ([arXiv:2602.11988](https://arxiv.org/abs/2602.11988)) is the only published empirical evidence on AGENTS.md effectiveness as of May 2026. Its two headline numbers: LLM-generated context files **−3% success / +20% cost**, human-written files **+4% success when limited to non-inferable details**. Both numbers are load-bearing for this decision.
- Three independent vendor docs converge on size discipline: Anthropic Claude Code memory (<https://code.claude.com/docs/en/memory>) "target under 200 lines"; Anthropic best practices (<https://code.claude.com/docs/en/best-practices>) "ruthlessly prune"; Cursor rules (<https://cursor.com/docs/context/rules>) "keep rules under 500 lines" and "reference files instead of copying their contents".
- Two independent vendor docs converge on specificity: Cline rules (<https://docs.cline.bot/features/cline-rules>) "be specific, not vague"; Windsurf memories (<https://docs.windsurf.com/windsurf/cascade/memories>) "no need to add generic rules… these are already baked into Cascade's training data".
- OpenCode rules (<https://opencode.ai/docs/rules/>) explicitly says "Do NOT preemptively load all references - use lazy loading based on actual need", aligning with rule 8 (reference don't copy).
- The paved-road memory rule "Pas de vérif heuristique / bricolage" requires that mechanically-enforced rules be deterministic regex / arithmetic, not fuzzy heuristics. This is why content-judgement rules (5–8) are split into a checklist rather than encoded as a brittle classifier.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Strict discipline, mechanical fitness function + author checklist (chosen)** | Empirically backed (ETH +4% / −3%); Anthropic, Cursor, Cline, Windsurf doc convergence; deterministic CI gate on size + forbidden sections; checklist handles unmechanisable judgement honestly | Cannot fully mechanise "non-inferable" — partial enforcement is an explicit tradeoff |
| No discipline (leave to authors) | Maximum flexibility | ETH measured the cost of undisciplined files: −3% success / +20% cost; contradicts evidence |
| Liberal cap only (≤500 lines, no other rules) | Less friction; matches Cursor's looser ceiling | 500 lines burns excessive context budget; ignores Anthropic's stricter 200 number; ignores ETH's forbidden-content finding |
| Reuse Anthropic CLAUDE.md guidance verbatim | Mature, well-documented | Couples paved road to Anthropic doc evolution; redundant when ETH + Cursor + Cline + Windsurf converge on the same rules anyway |
| Bespoke style guide invented for the paved road | Tailored to our needs | Reinvents the wheel; contradicts boring-choice discipline ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)) and baseline-alignment ([AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md)); no adopter signal |

## Decision

Adopted because the Y-statement above identifies the empirical evidence (ETH 2602.11988 + Anthropic + Cursor + Cline + Windsurf convergence) requires a mechanically enforceable subset plus a content-judgement checklist; the split is the minimum sufficient discipline.

Ten authoring rules, split between mechanical fitness function and review checklist.

### Mechanically enforced — Tier-2 fitness function

Script: [`scripts/fitness/run-agents-md-authoring-discipline.ts`](../../scripts/fitness/run-agents-md-authoring-discipline.ts).

| # | Rule | Enforcement | Source |
|---|---|---|---|
| 1 | `AGENTS.md` ≤ **200 lines** | Hard fail | Anthropic memory docs |
| 2 | No top-level `##` header matching `Architecture\|Overview\|Project Purpose\|About\|Description\|Stack\|Tech Stack` (case-insensitive) | Hard fail | ETH arXiv:2602.11988 |
| 3 | No fenced code block > **20 lines** | Soft warn | Cursor rules ("reference files don't copy") |
| 4 | At most **8 top-level `##` sections** | Soft warn | Anthropic best practices ("ruthlessly prune") |

### Author checklist — content judgement

Checklist: [`fragments/checklists/agents-md-authoring-discipline.md`](../../fragments/checklists/agents-md-authoring-discipline.md).

| # | Rule | Source |
|---|---|---|
| 5 | **Non-inferable only** — every line describes something an agent cannot derive from `package.json` / framework conventions / canonical docs | ETH arXiv:2602.11988 |
| 6 | **Specific, not vague** — concrete verifiable directives, not "write clean code" | Cline, Anthropic memory |
| 7 | **No self-evident rules** — omit anything an LLM already does by default | Anthropic best practices, Windsurf memories |
| 8 | **Reference files, do not copy** — link to AgDRs / vendor docs, do not inline content | Cursor rules, OpenCode rules |
| 9 | **Prioritise mechanical enforcement** — if a rule can be enforced by a hook, CI gate, or fitness function, write it there, not here. Mechanical gates are deterministic; prose rules are probabilistic. | Anthropic best practices ("Hooks are deterministic and guarantee the action happens") |
| 10 | **AI-specific only** — if a rule applies equally to humans and AI agents (general engineering hygiene: cite sources, write tests, address root cause, no secrets in commits), it belongs in a regular paved-road AgDR, not here. `AGENTS.md` is for failure modes and constraints specific to LLM agents (confabulation, context window, training cutoff drift, sycophancy, unbounded exploration). | Filter principle codified in [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) |

## Consequences

- The paved-road `templates/AGENTS.md` stub stays small (currently ~30 lines) and is structurally constrained to remain so.
- `spr verify` invokes the Tier-2 fitness function on the consumer project's `AGENTS.md` (path configurable via `AGENTS_MD` env var); the pre-commit hook on this repo invokes it against `templates/AGENTS.md` directly.
- Consumer projects that need to document genuinely non-inferable architectural facts (e.g. an unusual monorepo package boundary) use **regular sections with neutral titles** (e.g. `## Build & test commands`, `## Monorepo invariants`) rather than the forbidden `## Architecture` / `## Overview`. The forbidden list targets the empirically-net-negative *content pattern*, not the legitimate practice of documenting non-inferable specifics.
- Rules 5–10 are not mechanically enforced; reviewers apply them on every `AGENTS.md` change. The checklist file is the canonical reference.
- The 200-line ceiling is a deliberate **shared budget across all rule sources**: the OpenCode `instructions[]` glob in `opencode.json` may include additional files, but the root `AGENTS.md` itself stays within 200 lines so it does not crowd out other context.
- **Rules 9 and 10 act as a double filter on what is allowed to enter `AGENTS.md` at all.** Concretely: a rule like "verify with tests before claiming done" is already enforced mechanically by [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) (husky pre-commit) + [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md) (SAST) + [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) (PR-Agent) + [AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md) (testing pyramid), so per rule 9 it MUST NOT be written in `AGENTS.md`. A rule like "cite your sources when claiming a fact" applies to humans too, so per rule 10 it belongs in [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) (PR review) or [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) (trusted sources), not in `AGENTS.md`. The behavioural rules that survive both filters ship inside `templates/AGENTS.md` via [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md).

## Extension — transient project-local agent behavior overrides (System 2)

> Mechanism for a consumer dev to layer **transient project-local agent behavior overrides** on top of `AGENTS.md` without committing them — typical use cases: build-phase carve-outs ("zero users in prod, Prisma migrate reset is OK"), environment permissions ("SSH prod allowed for me"), migration-cleanup rules ("delete any reference to the legacy Spring Boot stack on sight"). The mechanism is pinned here; the **content** of any consumer's `AGENTS.local.md` stays out of scope (transient, personal, never formalised — consistent with the prior decision not to encode brouillon/transient elements into AgDRs).
>
> ⚠️ **Disambiguation — two override systems coexist** : this AgDR-0159 extension is **System 2** (agent behavior, transient, gitignored, slash `/agent-override*`). The sister system **System 1** ([AgDR-0006](AgDR-0006-paved-road-override-mechanism.md)) handles **paved-road decision overrides** (committed, business-domain only, surfaces `agdr.overrides.yaml` + `docs/agdr/local/AgDR-LOCAL-*.md`, slash `/agdr-override*`). The two never share files, commands, or recipes. The word "override" alone is ambiguous in this codebase — always qualify which system you mean.

### Pinned components

| Component | Path / surface | Pin |
|---|---|---|
| **Override file** | `AGENTS.local.md` at the consumer project root | Pre-created (with usage-docs header) by `spr init`. Gitignored by `templates/monorepo-base/.gitignore`. `spr init` / `spr sync` NEVER overwrite an existing `AGENTS.local.md` — consumer content is preserved. |
| **opencode loading** | `opencode.json` `instructions: ["AGENTS.local.md"]` | Merged into the `AGENTS.md` context on every session start (opencode-native semantics per [opencode rules doc](https://opencode.ai/docs/rules/) *"All instruction files are combined with your `AGENTS.md` files"*). |
| **Slash commands** | `templates/.opencode/commands/agent-override.md` + `agent-override-clear.md` | `/agent-override <text>` appends to the file AND injects the rule into the current session (the dual-write is the load-bearing reason the slash exists — opencode does not re-read `instructions` files mid-session). `/agent-override-clear` resets the file and warns that the current session still carries any overrides accepted earlier. **Inspection is shell-side only** (`just agent-override-show` or `!`just agent-override-show``) — no `/agent-override-show` slash exists because the operation is a pure printer that adds no LLM value over the recipe. |
| **`just` recipes** | `agent-override-add <text>` / `agent-override-show` / `agent-override-clear` in `templates/monorepo-base/justfile` | Shell side of the same operations. Appended overrides carry a UTC timestamp header (`## Override added <ISO-8601>`) so future-you can reason about staleness. |

### Lifecycle

- **Purely manual.** Each override block in `AGENTS.local.md` carries its own deletion criterion ("Lifecycle: delete when ..."). No auto-rotation, no expiry, no warning at N days. The agent does NOT prune the file; the consumer does.
- The `## Override added <timestamp>` heading injected by `agent-override-add` is for human reference only — agents read the body as additional `AGENTS.md` context.
- **Re-init resets the file** only if the consumer has deleted it. `spr init` skips re-emission when `AGENTS.local.md` already exists (line of defence against accidental clobber).

### Distinction from neighbouring mechanisms

- **`~/.config/opencode/AGENTS.md`** (opencode-native) — cross-project, per-dev personal rules. Use for "I always want tabs / I'm a senior Go dev / start replies with the answer". Out of scope of this AgDR — adopt the native path as-is, no paved-road convention layered on top.
- **`AGENTS.md`** (root) — committed, team-wide, paved-road-disciplined per rules 1–10 above. Project-wide invariants; long-lived.
- **`AGENTS.local.md`** (this extension) — gitignored, per-dev per-project, transient. Build-phase carve-outs and migration cleanup rules belong here, not in committed `AGENTS.md`.

### Why not encode the content here

This AgDR pins only the **mechanism** — file name + slash commands + `just` recipes + opencode hook. The **content** of any consumer's `AGENTS.local.md` is deliberately transient and per-environment; encoding individual overrides into AgDRs would be the anti-pattern the prior "no overformalization of transient elements" decision targets. Mechanism = paved-road convention; content = consumer judgement.

### Trip wires (extension-specific)

- **Reopen toward upstream native support** if opencode ships an `AGENTS.local.md` (or equivalent) loader by default — retire the `instructions` entry and the gitignore pin if the loader auto-discovers the file.
- **Reopen toward a Tier-2 fitness function** if drift in the `instructions` field starts to bite (consumer projects accidentally lose the `AGENTS.local.md` entry) — extend `run-opencode-budget-baseline.ts` (AgDR-0164) to pin the entry's presence.
- **Reopen toward expiry telemetry** if the team grows past ~5 devs and stale overrides become a meaningful drag — emit a session-start warning when an override block is older than 90 days.

## Token budget (extension)

McKinley innovation tokens spent **for this extension**: **0**. opencode's `instructions` field is the documented native hook ([opencode rules doc](https://opencode.ai/docs/rules/)); slash commands + just recipes compose pinned tools already adopted via [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) + [AgDR-0151](AgDR-0151-just-as-root-task-runner.md). The convention layered on top is a filename and a delete-discipline — zero invention.

### Trip wires

- **Reopen** if Anthropic or ETH publish a revised size budget materially different from 200 lines.
- **Reopen** if the `AGENTS.md` upstream spec adds required sections that conflict with our forbidden list.
- **Reopen** if a new empirical study with comparable methodology contradicts the ETH findings.

### Token budget

McKinley innovation tokens spent: **0**. Adopting empirically-validated discipline whose rules converge across Anthropic, Cursor, Cline, Windsurf and one peer-reviewed study is the textbook boring choice.

## Baseline & Deviations

**Baseline:** [ETH Zurich — empirical study of agent-config files (arXiv:2602.11988)](https://arxiv.org/abs/2602.11988) + [Anthropic — Claude Code memory / best-practices](https://docs.claude.com/en/docs/claude-code/memory) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/2026/https://arxiv.org/abs/2602.11988
**SourceTier:** peer-reviewed
**Alignment:** Full

**Verified aspects:** The size / specificity / "non-inferable details only" authoring rules are taken directly from the ETH study's empirical findings; the load-context-lazily and memory-hygiene rules follow Anthropic's published Claude Code memory guidance. Cursor / Cline / Windsurf rule-file docs (cited in Context) corroborate the cross-agent convergence.

## Artifacts

- [scripts/fitness/run-agents-md-authoring-discipline.ts](../../scripts/fitness/run-agents-md-authoring-discipline.ts) — Tier-2 fitness function (rules 1–4)
- [fragments/checklists/agents-md-authoring-discipline.md](../../fragments/checklists/agents-md-authoring-discipline.md) — author / reviewer checklist (rules 5–8)
- [templates/AGENTS.md](../../templates/AGENTS.md) — canonical paved-road `AGENTS.md` stub the rules are first verified against
- ETH Zurich empirical study: <https://arxiv.org/abs/2602.11988>
- Anthropic Claude Code memory docs: <https://code.claude.com/docs/en/memory>
- Anthropic Claude Code best practices: <https://code.claude.com/docs/en/best-practices>
- Cursor rules documentation: <https://cursor.com/docs/context/rules>
- Cline rules documentation: <https://docs.cline.bot/features/cline-rules>
- Windsurf memories documentation: <https://docs.windsurf.com/windsurf/cascade/memories>
- OpenCode rules documentation: <https://opencode.ai/docs/rules/>
- Cross-references: [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) (the file this discipline governs), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring-choice discipline), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) (baseline alignment).
