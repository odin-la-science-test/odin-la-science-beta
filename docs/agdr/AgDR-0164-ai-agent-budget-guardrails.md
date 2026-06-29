---
id: AgDR-0164
timestamp: 2026-05-13T18:15:00Z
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
    script: scripts/fitness/run-opencode-budget-baseline.ts
---

# AI agent budget guardrails: pin OpenCode compaction + tool-output truncation + continue-on-deny=false

> In the context of an AI-agent paved-road on OpenCode where unbounded agent sessions can spiral in token cost, I decided three budget guardrails — pin OpenCode compaction, truncate tool output, continue-on-deny=false — codified in opencode.json + AGENTS.md, to achieve cost predictability, accepting some loss of agent autonomy on long tasks.

## Context

- This AgDR fills the **agent-side architectural residual** of OWASP LLM10 mitigation after the AgDR-0159 double filter routes every other mitigation to its proper layer:

 | OWASP LLM10:2025 mitigation | Filter outcome |
 |---|---|
 | Input validation, output format validation | **Rejected — rule 10**: general AppSec, [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md) |
 | Rate limiting (server) | **Rejected — rule 10**: general, [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md) NestJS throttler |
 | Logging + anomaly detection | **Rejected — rule 10**: general observability, [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) / [0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) / [0125](AgDR-0125-loki-as-logs-aggregator.md) |
 | RBAC / least-privilege | **Rejected — rule 9**: mechanical, [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) |
 | Sandbox network egress | **Rejected — rule 9**: mechanical, [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) (`webfetch` / `websearch` tri-state + `doom_loop: deny`) |
 | Resource allocation / timeouts / throttling at agent level | **Kept** — OpenCode-native, pinnable in `opencode.json`, AI-specific |
 | LLM-provider spend cap (per-tenant, per-virtual-key) | **Delegated** to [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) extension at LiteLLM gateway |
 | Max agentic iterations (step cap) | **Delegated** to the sub-agent usage policy ([AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md)) where sub-agents are defined |
 | Adversarial robustness training; watermarking; glitch-token filtering | **Rejected — rule 10**: model-side concerns, not consumer-side of the paved road |

- OpenCode schema (verbatim from <https://opencode.ai/config.json>) exposes the following budget-relevant levers:

 | Path | Type | Default | Description (verbatim) |
 |---|---|---|---|
 | `compaction.auto` | boolean | `true` | *"Enable automatic compaction when context is full"* |
 | `compaction.prune` | boolean | `true` | *"Enable pruning of old tool outputs"* |
 | `compaction.tail_turns` | integer ≥0 | `2` | *"Number of recent user turns…to keep verbatim during compaction"* |
 | `tool_output.max_lines` | integer >0 | `2000` | *"Maximum lines of tool output before it is truncated and saved to disk"* |
 | `tool_output.max_bytes` | integer >0 | `51200` | *"Maximum bytes of tool output before it is truncated and saved to disk"* |
 | `experimental.continue_loop_on_deny` | boolean | — | *"Continue agent loop when tool call denied"* |
 | `provider.[name].options.timeout` | integer >0 / false | `300000` | *"Timeout in milliseconds for requests. Default 5 minutes. `false` disables."* |
 | `agent.[name].steps` | integer >0 | — | *"Maximum number of agentic iterations before forcing text-only response"* (delegated to AgDR-0167) |

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Pin OpenCode-native budget levers + delegate cost-side + step-cap (chosen)** | Each value sourced to OpenCode schema verbatim; mechanical fitness function locks against drift; cost-side and step-cap delegated to their proper layers per AgDR-0159 double filter | Three of four values mirror current defaults — the win is anti-drift, not stricter |
| Tighten defaults aggressively (e.g. `tool_output.max_lines: 500`, `tail_turns: 1`) | Smaller context footprint | No published evidence that tighter values improve B2B SaaS coding sessions; ETH 2602.11988 over-tightening is documented anti-pattern; would force re-validation per codebase |
| No pinning (trust OpenCode defaults across versions) | Zero config | Defaults can shift between OpenCode versions; consumers silently drift; paved-road discipline requires explicit baselines per [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) |
| Encode budget rules as `AGENTS.md` prose | Portable across orchestrators | Violates [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 — these are mechanically enforceable in `opencode.json` |
| Implement a custom budget-tracker plugin under `.opencode/plugins/` | Maximum control | Reinvents what OpenCode exposes natively via schema; increases maintenance surface; violates boring-choice |

## Decision — extend `templates/opencode.json`

Adopted because the Y-statement above identifies that pinning OpenCode-native compaction/tool_output/continue_loop levers at documented values protects against silent drift across OpenCode versions; cost-side spend caps and step caps are delegated to AgDR-0174 + AgDR-0167 respectively.

Added alongside the existing `permission` block (full file at [`templates/opencode.json`](../../templates/opencode.json)):

```json
{
 "compaction": {
 "auto": true,
 "prune": true,
 "tail_turns": 2
 },
 "tool_output": {
 "max_lines": 2000,
 "max_bytes": 51200
 },
 "experimental": {
 "continue_loop_on_deny": false
 }
}
```

`provider.*.options.timeout: 300000` is **not** pinned at the template level because provider blocks are project-specific (each consumer wires the provider stack per [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md)). The 5-minute default is documented here as the canonical pin to apply at provider-wiring time.

## Consequences

- `templates/opencode.json` now carries explicit `compaction`, `tool_output`, and `experimental.continue_loop_on_deny` blocks. The Tier-2 fitness function [`scripts/fitness/run-opencode-budget-baseline.ts`](../../scripts/fitness/run-opencode-budget-baseline.ts) hard-fails if any of the six pinned values drifts in a consumer-project file.
- **`continue_loop_on_deny: false`** is the single explicit divergence from OpenCode's experimental default. Motivation: if a `deny` rule from [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) fires (e.g. `rm -rf*`, `sudo *`, `npm publish*`), the agent must halt the iteration rather than loop-retry around the gate — anti-circumvention.
- **No addition to `AGENTS.md`**. All four pins live in `opencode.json` per [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 (mechanical priority). The behavioural complements are already in [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) (rules 3 *lazy-load* + 5 *bound exploration*) and [AgDR-0161](AgDR-0161-adversarial-input-discipline.md) (rule 3 *re-confirm destructive*).
- **Sub-agent `agent.<name>.steps`** is intentionally NOT pinned by this AgDR. The sub-agent usage policy ([AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md)) sets per-agent step caps in `templates/.opencode/agents/<name>.md` frontmatter or in `agent.<name>` entries of `opencode.json`.
- **LiteLLM virtual-key spend limit** is intentionally NOT in scope of this AgDR. It belongs at the LiteLLM gateway (server-side, per-tenant), not at the OpenCode-client side. **Fulfilled by [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) "Budget, attribution & alerting (extension)" section** — build-phase rewrite-over per 2026-05-13 Phase I.F.6.

### Trip wires

- **Reopen** if OpenCode ships a documented top-level step cap or a `budget` block exposing token / cost limits directly — migrate from the indirect compaction/truncation pins to the direct lever.
- **Reopen** if OpenCode upgrades its defaults materially (e.g. `tail_turns: 2 → 1` upstream) and benchmark evidence shows the new value is better for B2B SaaS coding sessions — adopt and update the pin.
- **Reopen** if `experimental.continue_loop_on_deny` graduates out of `experimental` and the field is renamed — track upstream and rewrite the pin.

### Token budget

McKinley innovation tokens spent: **0**. Every pinned value is a verbatim OpenCode schema default; the single divergence (`continue_loop_on_deny: false`) is the only documented choice that strengthens anti-circumvention without inventing anything.

## Baseline & Deviations

**Baseline:** [OpenCode JSON schema](https://opencode.ai/config.json) + [OWASP Top 10 for LLM Applications 2025 — LLM10:2025 Unbounded Consumption](https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/) — **Accessed:** 2026-05-13
**Archived:** https://web.archive.org/web/20260514055353/https://opencode.ai/config.json
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- `compaction` field shape and each sub-key (`auto`, `prune`, `tail_turns`) match the OpenCode schema definitions verbatim.
- `tool_output` field shape and `max_lines`/`max_bytes` keys match the OpenCode schema definitions verbatim.
- `experimental.continue_loop_on_deny` exists in the OpenCode schema as documented; the chosen value `false` is explicitly named in the schema description as the agent-halt behaviour.

## Artifacts

- [templates/opencode.json](../../templates/opencode.json) — canonical paved-road `opencode.json` carrying the budget block (Tier-2 verification config)
- [scripts/fitness/run-opencode-budget-baseline.ts](../../scripts/fitness/run-opencode-budget-baseline.ts) — Tier-2 fitness function (asserts every pinned value present and equal)
- OpenCode JSON schema: <https://opencode.ai/config.json>
- OWASP LLM10:2025 Unbounded Consumption: <https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/>
- MITRE ATLAS AML.T0029 Denial of ML Service: <https://atlas.mitre.org/techniques/AML.T0029/> <!-- # agdr-skip-url-check -->
- MITRE ATLAS AML.T0034 Cost Harvesting: <https://atlas.mitre.org/techniques/AML.T0034/> <!-- # agdr-skip-url-check -->
- Anthropic *How we built our multi-agent research system* (token economics: 4x / 15x): <https://www.anthropic.com/engineering/multi-agent-research-system>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md), [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md), [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md), [AgDR-0161](AgDR-0161-adversarial-input-discipline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md).
