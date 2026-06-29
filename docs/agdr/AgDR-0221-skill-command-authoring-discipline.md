---
id: AgDR-0221
timestamp: 2026-06-03T10:30:00Z
agent: claude-code
model: claude-opus-4-8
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
    script: scripts/fitness/run-skill-authoring-discipline.ts
---

# Skill/command authoring discipline: concise, principle-over-enumeration, exhaustive-via-discovery, evergreen

> In the context of paved-road agent skills (`.opencode/skills/`) that drift verbose and brittle — several exceed the AgDR-0159 budget and hardcoded step lists rot as consumers evolve — I decided a skill/command authoring discipline extending AgDR-0159, enforced by a fitness function, to keep skills high-signal and self-maintaining, accepting that some rules rest on reviewer judgement.

## Context

- AgDR-0159 codifies authoring discipline (≤200 lines, non-inferable-only, specific-not-vague) **for `AGENTS.md` only**; the skill/command surface is ungoverned.
- Measured drift: `.opencode/skills/*/SKILL.md` range 85→266 lines (`browser-test`, `pentest` at 266; `full-audit` 186), while `.opencode/commands/*.md` are already lean (≤29) because they delegate to skills. The problem is concentrated in skills.
- Verbose skills cost context (Anthropic: "every token competes with conversation history and other context") **and** rot: a hardcoded route/endpoint/step list goes stale the moment the consumer app changes.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A. Authoring-discipline AgDR + fitness function** | concise + evergreen by rule; mechanically checkable; reuses the 0159 pattern | needs a verifier script; some rules need reviewer judgement |
| B. Status quo (skills ungoverned) | zero work | verbosity + rot drift already observed |
| C. Mechanical line-limit only | trivial to enforce | a cap alone does not stop hardcoded-checklist rot; concision ≠ resilience |

## Decision

Chosen: **A**, because a line budget alone (C) does not prevent the deeper failure mode — hardcoded enumeration that rots — whereas a principled discipline does, and Anthropic's own skill-authoring guidance already prescribes its core ("state the rule, then explain why so Claude can generalise to cases the skill did not spell out"). The six rules:

1. **Concise / non-inferable-only / specific-not-vague.** Inherit AgDR-0159. Do not restate what the agent can derive from the repo, `package.json`, framework conventions, or canonical docs.
2. **Principle over enumeration.** State *objective + invariant + the "why"*, not a mechanical step-by-step checklist; the reasoning is what lets the agent handle cases the skill never spelled out. Avoid walls of all-caps `MUST`/`NEVER` (a documented yellow flag).
3. **Exhaustiveness via a discovery invariant.** When a skill must be exhaustive ("test everything", "audit every file"), express it as *"enumerate `<items>` from source-of-truth `<X>`, apply oracle `<Z>` to each"* (routes ← router, overlays ← DOM, endpoints ← OpenAPI, modules ← registry) — never as a hardcoded list. Completeness comes from the invariant, not the enumeration.
4. **Evergreen.** No hardcoded values that rot (ports, URLs, route lists, UI copy, credentials). Derive config at runtime; assert on structure / ARIA roles, not volatile i18n strings. Concrete values may appear only as clearly-labelled illustrative examples.
5. **Progressive disclosure.** Keep `SKILL.md` lean; push long detail (large tables, edge-case catalogues, code templates) into sibling files the agent reads on demand.
6. **Fetch-before-cite, then test.** Ground non-obvious technical claims in fetched canonical docs (per AgDR-0160 guardrail 2); a skill's oracles are "reliable" only after at least one real run demonstrates them on a known positive and negative control.

Scope: applies to `.opencode/skills/*/SKILL.md` and `.opencode/commands/*.md`. Commands stay thin delegators to skills.

## Consequences

- New Tier-2 verifier `scripts/fitness/run-skill-authoring-discipline.ts` (mirrors `run-agents-md-authoring-discipline.ts`): soft per-skill size budget + smell flags (long hardcoded list literals, all-caps imperative walls, hardcoded `http://localhost:<port>` / absolute-URL constants outside example blocks). Findings are warnings reviewers adjudicate, not hard build breaks, mirroring 0159.
- Existing skills are audited against the discipline and slimmed — beginning with `browser-test` (266 lines), which is re-expressed as objective + invariants + discovery oracles rather than a step catalogue.
- Consumers inherit the rule + verifier on the next paved-road sync; OLS receives the mirrored AgDR.
- The verifier-class skills (`browser-test`, `api-test`, `pentest`, `full-audit`) share a documented shape — [verification-skill-fault-discovery.md](../../fragments/checklists/verification-skill-fault-discovery.md) (shape + checklist) — whose per-item fault-discovery depth is governed by AgDR-0222. Each declares a one-line `Verification-skill` header; the skills stay separate (not merged).
- Reviewer judgement still carries rules 1–2 and 6 (concision, principle-over-enumeration, "tested"); the verifier mechanises only what is mechanically detectable, per the AgDR-0156 verifier-coverage philosophy.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-03
**Alignment:** N/A

**Justification:** The conceptual baseline (Anthropic "Skill authoring best practices", a dynamic docs-site page) has no Wayback snapshot at authoring time, so it is marked N/A per the AgDR-0159 precedent and cited under Artifacts instead; the discipline is an internal extension of AgDR-0159, not an external-standard adoption.

## Artifacts

- <https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices> — Anthropic, Skill authoring best practices (conciseness; "state the rule, then explain why so Claude can generalise"; avoid all-caps imperatives; iterative testing).
- <https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills> — Anthropic engineering, progressive disclosure as the core scaling principle.
- <https://opencode.ai/docs/rules/> — OpenCode rules/instructions surface that loads these skills (lazy-load context).
- <https://github.com/anthropics/skills> — Anthropic public Agent Skills repository (reference structure).
