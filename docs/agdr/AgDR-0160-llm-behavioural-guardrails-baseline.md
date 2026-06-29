---
id: AgDR-0160
timestamp: 2026-05-13T16:30:00Z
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
    sha256: 9e547bdffa7527928c33447ca146db138bd654a5e1dfe6c1f83b8c0f1d416d4e
---

# LLM behavioural guardrails baseline embedded in `AGENTS.md`

> In the context of a paved-road using AI agents reading repo content and executing tool calls, facing the need for baseline LLM behavioural guardrails, I decided to embed a baseline guardrails block in AGENTS.md, to achieve mechanical guardrail propagation across agents, accepting honor-system enforcement.

## Context

- [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) adopted `AGENTS.md` as the entrypoint; [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) codified the authoring discipline. This AgDR populates the **behavioural** content of the file, restricted by AgDR-0159 rules 9 (prioritise mechanical) and 10 (AI-specific only).
- The AgDR-0159 double filter was applied to seven candidate rules surfaced during the Phase I.F.5 research sweep (R3–R7):

| Candidate                              | Filter outcome                                                                                                                                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Say "I don't know"                     | **Kept** — AI-specific (RLHF-induced confabulation), not mechanisable                                                                                                                                                                                                           |
| Quote-or-retract (cite doc URLs)       | **Rejected — rule 10**: citing sources is general hygiene, covered by [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) + [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md). Mechanical link-rot prevention is a separate concern. |
| Fetch-before-cite (read external docs) | **Kept** — AI-specific (training cutoff drift), not mechanisable post-hoc without telemetry                                                                                                                                                                                     |
| Lazy-load context                      | **Kept** — AI-specific (context window = LLM constraint, irrelevant to humans), not mechanisable post-hoc                                                                                                                                                                       |
| Verify before claiming done            | **Rejected — rule 9**: already gated by AgDR-0013 + AgDR-0138 + AgDR-0175 + AgDR-0111                                                                                                                                                                                           |
| Push back / no sycophancy              | **Kept** — AI-specific (Sharma 2310.13548 RLHF artifact), not mechanisable                                                                                                                                                                                                      |
| Bound exploration scope                | **Kept** — AI-specific framing of unbounded context consumption, not mechanisable post-hoc                                                                                                                                                                                      |

- Five candidates survived. They form the baseline.

## Options Considered

| Option                                                    | Pros                                                                                                                                                          | Cons                                                                                                                                  |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **5-rule baseline post AgDR-0159 double filter (chosen)** | Each rule sourced to LLM-specific published evidence; each rule survives both rules 9 and 10; fits within AgDR-0159 size budget (~25 lines added to template) | Cannot enforce at runtime — depends on agent compliance; the boundary between AI-specific and general is occasionally judgement-bound |
| 7-rule baseline (no double filter applied)                | Covers more failure surface                                                                                                                                   | Two rules duplicate mechanical gates / general AgDRs — context bloat for zero added safety, contradicts AgDR-0159 rules 9 and 10      |
| Maximalist baseline (15+ rules)                           | Maximum coverage                                                                                                                                              | Bloats `AGENTS.md`, violates AgDR-0159 rule 4 (≤8 sections) and the ETH 2602.11988 finding on over-instruction                        |
| Minimalist baseline (2–3 rules)                           | Maximum brevity                                                                                                                                               | Leaves Sharma sycophancy + Anthropic lazy-load + training cutoff unaddressed; under-covers the documented LLM failure surface         |
| No baseline (leave to consumers)                          | Maximum flexibility                                                                                                                                           | Defeats the paved-road premise; every consumer re-discovers the same five rules; squanders the research investment of phases R3–R7    |
| Rules in separate file (`.opencode/rules/guardrails.md`)  | Cleaner OpenCode-internal separation                                                                                                                          | Splits agent-facing rules from `AGENTS.md` portability layer; consumers using Codex / Cursor / Windsurf / Copilot would not see them  |

## Decision — the 6 rules

Adopted because the Y-statement above identifies these as the LLM-specific guardrails that survive the AgDR-0159 double filter (rule 9 mechanical priority + rule 10 AI-specific only). Rules 1–5 are the survivors of the original seven candidates from Phase I.F.5 R3–R7 research; rule 6 (authority precedence) closes the source⇄AgDR⇄code conflict-resolution gap — an LLM-specific failure mode (training-cutoff drift + decision-record staleness) that the original five did not cover.

Embedded as `## Behavioural guardrails` section in `templates/AGENTS.md`.

| #   | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | LLM-specific failure mode                                                                                                                                                                                       | Source                                                                                                                                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Say "I don't know"** when uncertain rather than fabricate an answer.                                                                                                                                                                                                                                                                                                                                                                                                                                                 | RLHF-induced confabulation — agents trained to produce confident-sounding output default to fabrication when their context lacks the answer.                                                                    | Anthropic _reduce-hallucinations_ docs: _"Allow Claude to say 'I don't know': this simple technique can drastically reduce false information."_                                                                                                   |
| 2   | **Fetch-before-cite**: when referencing an external API, library, version or function signature, fetch and quote the canonical documentation rather than rely on training memory.                                                                                                                                                                                                                                                                                                                                      | Training cutoff drift — APIs rename / deprecate / change signatures between training cutoff and runtime; memorised facts go stale.                                                                              | Anthropic best practices: _"Give URLs for documentation and API references"_ so Claude reads them directly rather than inferring.                                                                                                                 |
| 3   | **Lazy-load context**: read files and references only as actually needed; do not preemptively load entire directories, unrelated rule files, or reference material that might be useful later.                                                                                                                                                                                                                                                                                                                         | Context window saturation — LLM performance degrades as context fills, earlier instructions get "forgotten", token cost scales with size.                                                                       | OpenCode rules docs verbatim: _"Do NOT preemptively load all references - use lazy loading based on actual need."_ Anthropic _effective context engineering_: _"Context must be treated as a finite resource with diminishing marginal returns."_ |
| 4   | **Push back on wrong premises**: when the user's premise looks wrong, surface the disagreement with evidence rather than acquiesce. Sycophantic agreement is a failure mode, not politeness.                                                                                                                                                                                                                                                                                                                           | Sycophancy bias — reproducible across five frontier assistants per [Sharma et al. arXiv:2310.13548](https://arxiv.org/abs/2310.13548); agents trained on user-feedback signal prefer agreement over correction. | Sharma et al. 2310.13548 (Anthropic).                                                                                                                                                                                                             |
| 5   | **Bound exploration scope**: do not silently expand an investigation across the codebase. Either work within a stated scope, ask the user for scope, or delegate to a sub-agent with a bounded mandate.                                                                                                                                                                                                                                                                                                                | Unbounded exploration consumes the agent's context budget, dilutes signal, and produces "infinite exploration" failure mode per Anthropic.                                                                      | Anthropic best practices: _"The infinite exploration. Fix: Scope investigations narrowly or use subagents so the exploration doesn't consume your main context."_                                                                                 |
| 6   | **Authority precedence**: when sources conflict, weight them **reliable external sources/refs** (the [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) `SourceTier` tiers) **> executed AgDR > repo reality (code)**. Code contradicting an executed AgDR is drift to correct _toward_ the AgDR (not proof the AgDR is wrong); a reliable-source⇄AgDR conflict is resolved by **correcting the AgDR record** (per the project's amendment discipline), never by silently following either against the other. | Training-cutoff drift + decision-record staleness — an agent may treat stale code (or a stale AgDR) as ground truth, or follow a memorised "fact" over the recorded decision.                                   | Derived from rule 2 (fetch-before-cite) + [AgDR-0176](AgDR-0176-citation-source-quality-extension.md) SourceTier + [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) forced-retrieval grounding.                                  |

## Consequences

- `templates/AGENTS.md` gains a `## Behavioural guardrails` section of ~25 lines containing the five rules verbatim with source links. Total file stays well within the AgDR-0159 200-line ceiling and 8-section soft cap.
- The five rules ship to every consumer project via `spr init` / `spr sync`. Consumer projects do not invent their own; deviations are visible in git diff at sync time.
- **Rules historically considered but rejected** by the AgDR-0159 double filter are documented in the Context table above so future contributors do not re-litigate them without first invoking either rule 9 or rule 10 to justify the change.
- **No runtime enforcement** is claimed. The presence of the section is mechanically verified by Tier-1 git-diff against `templates/AGENTS.md`. Whether the agent obeys each rule is a probabilistic property of the agent + the rule's clarity, not a deterministic guarantee.
- **Hooks remain primary for anything mechanisable.** This AgDR does NOT establish that "rules in AGENTS.md" are equivalent to "rules enforced by hooks". Per AgDR-0159 rule 9 they are explicitly inferior — any rule on this list that becomes mechanisable in the future (e.g. via OpenCode telemetry exposing tool-use logs to CI) should migrate to a hook / fitness function and be removed from `AGENTS.md`.

### Trip wires

- **Reopen** if a new peer-reviewed study materially contradicts any of the five LLM-specific failure modes (especially Sharma 2310.13548 on sycophancy or the Anthropic context-saturation evidence).
- **Reopen** if OpenCode (or whichever orchestrator the paved road runs on) exposes runtime telemetry that lets any of these rules be mechanically verified post-hoc — then migrate to a fitness function per AgDR-0159 rule 9.
- **Reopen** if the failure-mode taxonomy expands (e.g. a sixth widely-documented LLM-specific failure mode emerges) and survives the AgDR-0159 double filter.

### Token budget

McKinley innovation tokens spent: **0**. Each of the five rules is sourced to an established vendor or peer-reviewed paper. The structure (five rules in AGENTS.md, double filter applied) is the textbook boring choice given the empirical evidence in [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md).

## Baseline & Deviations

**Baseline:** [Anthropic _reduce-hallucinations_ docs](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations) + [Anthropic Claude Code best practices](https://code.claude.com/docs/en/best-practices) + [OpenCode rules docs](https://opencode.ai/docs/rules/) — **Accessed:** 2026-05-13
**Archived:** https://web.archive.org/web/20260509010534/https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- Rule 1 ("Say I don't know") maps verbatim to Anthropic's documented technique: _"Allow Claude to say 'I don't know': Explicitly give Claude permission to admit uncertainty."_
- Rule 2 ("Fetch-before-cite") maps to Anthropic's documented guidance: _"Give URLs for documentation and API references"_ so Claude reads them directly.
- Rule 3 ("Lazy-load context") maps verbatim to OpenCode's documented rule: _"Do NOT preemptively load all references - use lazy loading based on actual need."_

## Artifacts

- [templates/AGENTS.md](../../templates/AGENTS.md) — `## Behavioural guardrails` section is the canonical artefact (Tier-1)
- Anthropic _reduce-hallucinations_ docs (rule 1): <https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations>
- Anthropic Claude Code best practices (rules 2, 5): <https://code.claude.com/docs/en/best-practices>
- Anthropic _effective context engineering_ (rule 3): <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- OpenCode rules documentation (rule 3): <https://opencode.ai/docs/rules/>
- Sharma et al. on sycophancy in LLMs (rule 4): <https://arxiv.org/abs/2310.13548>
- Aider tips on API/version hallucination (rule 2 supporting evidence): <https://aider.chat/docs/usage/tips.html>
- ETH Zurich AGENTS.md study (context bloat evidence): <https://arxiv.org/abs/2602.11988>
- Cross-references: [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md) (the file this AgDR populates), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) (authoring discipline whose double filter selected these five rules), [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (the orchestrator), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) / [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md) / [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) / [AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md) (mechanical gates that absorbed "verify before done"), [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) / [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) (general AgDRs that absorbed "cite your sources").
