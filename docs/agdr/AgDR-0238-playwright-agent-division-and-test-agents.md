---
id: AgDR-0238
timestamp: 2026-06-12T13:00:00Z
agent: claude-code
model: claude-fable-5
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: process
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/playwright-agent-division-and-test-agents.md
---

# Agent-driven Playwright: MCP-vs-CLI division rule + vendor Test Agents adoption

> In the context of agent-driven Playwright testing, facing no rule for when agents use live MCP browsing versus committed CLI specs, I decided to codify the vendor division rule and adopt Playwright Test Agents, to achieve durable regression specs from exploration, accepting a two-way-door dependency on vendor agent definitions.

## Context

- The corpus already owns the two halves separately — [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md) the CLI test-runner path, [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md) the Playwright MCP activation profile — but no record states when an agent should use which, and the verification skills (browser-test / ux-sweep class, [AgDR-0226](AgDR-0226-ux-maturity-verification-skill.md)) re-pay LLM inference + accessibility-tree tokens on every run for checks that never change.
- The vendor now draws this line explicitly: the [microsoft/playwright-mcp README](https://github.com/microsoft/playwright-mcp) positions MCP for "specialized agentic loops that benefit from persistent state, rich introspection, and iterative reasoning over page structure, such as exploratory automation, self-healing tests, or long-running autonomous workflows", while CLI invocations "are more token-efficient: they avoid loading large tool schemas and verbose accessibility trees into the model context".
- Playwright ships official **Test Agents** since v1.56: three agent definitions ("collections of instructions and MCP tools") scaffolded by `npx playwright init-agents --loop=<vscode|claude|opencode>` — **planner** (explores the app, emits a Markdown test plan into `specs/`), **generator** (turns the plan into `@playwright/test` files, verifying selectors and assertions live against the running app), **healer** (replays a failing test, inspects the UI, patches and re-runs; marks the test skipped when it judges the app itself broken). The `--loop` targets match both the current orchestrator (Claude Code) and the post-bascule one (OpenCode, [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)).
- Boundary records that must survive this decision: agent-authored tests ship in-PR and run in-loop ([AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md) §12); autonomous agent exploration stays "an opportunistic Playwright-MCP net, never the socle" ([AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md)); the LLM is never the oracle ([AgDR-0199](AgDR-0199-pentest-as-dynamic-adversarial-verification.md)).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **(A) Division rule + adopt Test Agents (chosen)** | Vendor-maintained authoring/healing prompts replace bespoke prompting; generator verifies selectors live (kills the top source of agent-authored-spec flakiness); reviewable Markdown plans in `specs/`; healer gives a repair loop cheaper than human re-authoring; division rule is the vendor's own positioning | Definitions must be regenerated on Playwright updates; one more vendored artifact per repo |
| (B) Division rule only, keep hand-rolled authoring | No new dependency; rule alone already captures most token savings | Re-invents planner/generator/healer prompting per project without vendor maintenance; selector verification stays ad hoc |
| (C) Replace verification skills with Test Agents end-to-end | Single vendor surface | Category error: Test Agents author and repair tests; the verification skills are oracles with completeness invariants (AgDR-0221/0226/0228) — replacing them loses the deterministic-gate discipline |
| (D) Status quo (division implicit, no record) | Zero effort | The implicit split already produced drift (MCP sweeps re-checking never-changing flows); next agent re-litigates from scratch |

## Decision

Chosen: **(A)**, because the division rule is the vendor's own positioning (not an invention to maintain) and Test Agents replace bespoke authoring/healing prompting with vendor-maintained definitions whose generator verifies selectors live. The decision is a **two-way door** (agent definitions are repo files; generated specs are ordinary `@playwright/test` files that survive removal of the agents). The two parts:

1. **Division rule.** Live MCP browsing (per the AgDR-0172 activation profile) is for **stateful, one-off work**: exploring an unknown UI, reproducing a bug, verifying a fix, gathering selectors, and the verification skills' oracle runs. The moment a check needs to be **repeatable, cheap, or CI-run**, it must exist as a committed `@playwright/test` spec (AgDR-0115 path) executed headless with machine-readable reporters. **Graduation rule:** a confirmed MCP finding or a stabilized explored flow graduates into a committed regression spec — exploration is the discovery instrument, specs are the regression asset.
2. **Test Agents adoption.** Consumer projects run `npx playwright init-agents --loop=claude` (today; re-run with `--loop=opencode` at the AgDR-0157 bascule), commit the generated definitions plus a maintained `seed.spec.ts`, and regenerate definitions on Playwright upgrades. Planner/generator are the canonical path for authoring new E2E specs; healer is the first responder to a failing spec before any human (or bespoke-agent) re-authoring. Verification skills are **not** replaced — they remain the verification layer.

## Consequences

- The MCP-vs-CLI question stops being skill-lore: AgDR-0172 owns *how* to launch the MCP, AgDR-0115 owns the test framework, this record owns *when each applies*.
- Consumer wiring follow-ups (not part of this record): wire healer as a candidate step into autofix-style repair loops; ensure CLI runs by agents use json/junit reporters with the html reporter set to `open: 'never'`, and `--last-failed` / `--only-changed` for iteration.
- Verification-skill sweeps should harvest: any flow the sweep confirms as stable and load-bearing becomes a generated spec via planner/generator instead of being re-browsed every run.
- Definitions drift risk accepted: `init-agents` output is versioned with Playwright; regeneration after upgrades is a checklist item, not a fitness function (no mechanical hook exists yet — re-evaluate if the vendor ships one).

## Baseline & Deviations

**Baseline:** [Playwright documentation — Test Agents](https://playwright.dev/docs/test-agents) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/20260612125303/https://playwright.dev/docs/test-agents
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- Three agent definitions (planner / generator / healer) scaffolded via `npx playwright init-agents`, with `--loop` targets including `claude` and `opencode`.
- Generator "verifies selectors and assertions live as it performs the scenarios"; healer replays failing steps, patches, re-runs, and skips tests it judges broken-by-the-app.
- Agents are "collections of instructions and MCP tools", usable independently or chained.
- The MCP-for-exploration vs CLI-for-throughput positioning is the vendor's own (microsoft/playwright-mcp README, re-verified 2026-06-12).

## Artifacts

- Playwright Test Agents documentation: <https://playwright.dev/docs/test-agents>
- Playwright MCP repository (division-rule source): <https://github.com/microsoft/playwright-mcp>
- Playwright MCP long-form docs: <https://playwright.dev/mcp/introduction>
- @playwright/mcp npm package: <https://www.npmjs.com/package/@playwright/mcp>
- Playwright MCP servers explained (Playwright-team authored, automation vs testing split): <https://dev.to/debs_obrien/playwright-mcp-servers-explained-automation-and-testing-4mo0>
- Cross-references: [AgDR-0111](AgDR-0111-testing-strategy-pyramid-trophy-with-pyramid-defaults.md), [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md), [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md), [AgDR-0199](AgDR-0199-pentest-as-dynamic-adversarial-verification.md), [AgDR-0221](AgDR-0221-skill-command-authoring-discipline.md), [AgDR-0226](AgDR-0226-ux-maturity-verification-skill.md), [AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md).
