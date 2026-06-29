---
id: AgDR-0165
timestamp: 2026-05-13T18:40:00Z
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
    script: scripts/fitness/run-aibom-completeness.ts
---

# AIBOM + MCP/plugin/model provenance: extend SLSA/SBOM with AI-side artefacts pinned in `opencode.json`

> In the context of a SLSA L3 + CycloneDX SBOM paved-road also using AI agents, facing the need for AI-side artefact provenance, I decided to extend SBOM with an AIBOM section pinning MCP servers / plugins / model versions in opencode.json, to achieve audit-grade AI-stack provenance, accepting AIBOM is emerging-spec without ecosystem maturity.

## Context

- This AgDR fills the **AI-side supply-chain gap** that the general stack does not address. Filter outcomes for the relevant mitigations:

 | OWASP LLM03 / NIST §2.12 / ATLAS mitigation | Filter outcome |
 |---|---|
 | Vet data sources / suppliers (general) | **Rejected — rule 10**: [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) methodology |
 | Apply OWASP A06:2021 (vulnerable components) | **Rejected — rule 10**: [AgDR-0110](AgDR-0110-renovate-as-dependency-update-tool.md) + [AgDR-0140](AgDR-0140-trivy-as-container-image-scanner.md) |
 | SBOM (code / container) | **Rejected — rule 10**: [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md) |
 | Anomaly detection on supplied models | **Rejected — rule 10**: general observability, [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) / [0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) / [0125](AgDR-0125-loki-as-logs-aggregator.md) |
 | Encrypt edge models + attestation | **Rejected — rule 10**: managed models per [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md); not consumer-side |
 | **AIBOM (CycloneDX ML component inventory)** | **Kept** — AI-specific extension of [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md), mechanical |
 | **MCP server pinning + version refs** | **Kept** — AI-specific (MCP exists only in agent context), mechanical |
 | **Plugin allowlist + version pin** | **Kept** — AI-specific (OpenCode plugin layer), mechanical |
 | **Model pinning** | **Kept** — AI-specific, mechanical |
 | Signature verification (npm Provenance, Cosign) | **Trip wire** — broader 2026 ecosystem coverage not yet sufficient |

- CycloneDX 1.5 added `component[].type: "machine-learning-model"` and related ML BOM fields; CycloneDX 1.6 refined the schema. Per <https://cyclonedx.org/capabilities/mlbom/>, the canonical use case is *"Comprehensive bill of materials for AI/ML systems including models, datasets, and supporting infrastructure"*.
- The OpenCode schema (per <https://opencode.ai/config.json>) exposes `model`, `small_model`, `plugin[]`, and `mcp.*` as the four declaration sites for AI artefacts on the consumer side.
- ATLAS AML.T0110 *AI Agent Tool Poisoning* names the attack pattern: an adversary replaces / tampers with a tool an agent invokes (MCP server, plugin), so subsequent invocations execute attacker behaviour. Pin discipline + AIBOM are the documented architectural defence.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Extend SLSA/SBOM with AIBOM + pin discipline in opencode.json (chosen)** | Reuses [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md) tooling (no parallel stack); CycloneDX ML-BOM is the documented standard; opencode.json pinning is mechanical and verifiable; covers ATLAS AML.T0110 surface | AIBOM tooling maturity is 2024-2026 emerging; signature verification deferred as trip wire |
| Parallel AI-only inventory tool (bespoke registry) | Tailored | Invents a parallel system; contradicts [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) boring-choice; zero ecosystem adopter signal |
| Trust `opencode.json` without AIBOM | Zero ceremony | Misses NIST §2.12 *Value Chain* requirement; no traceability; OWASP LLM03 risk unmitigated |
| Pin only models, skip plugins / MCP | Smaller surface | MCP and plugins are exactly the ATLAS AML.T0110 *Tool Poisoning* surface — leaving them unpinned defeats the purpose |
| AGENTS.md prose-only ("always pin AI artefacts") | Portable | Violates [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 (mechanical priority); duplicates what fitness function enforces |

## Decision — concrete changes

Adopted because the Y-statement above identifies CycloneDX ML-BOM as the documented standard and `opencode.json` as the native declaration site for the AI-side supply chain that AgDR-0134 SBOM stack does not cover.

### A. `templates/opencode.json` extensions

```json
{
 "model": "anthropic/claude-opus-4-7",
 "small_model": "deepseek/deepseek-v4-pro",
 "plugin": [],
 "mcp": {}
}
```

Pin discipline:

- `model` / `small_model` — explicit `<provider>/<exact-model-id>` tuples. Aliases (`latest`, version-less ids, `*`) rejected by fitness function. The two defaults reflect the May 2026 snapshot in [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) consequences; rotation per [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) methodology does NOT require a new AgDR — only an `opencode.json` edit and AIBOM regeneration.
- `plugin[]` — each entry uses `pkg@x.y.z` (or `pkg@<commit-sha>` for git refs). `pkg`, `pkg@latest`, `pkg@^x.y.z`, `pkg@~x.y.z`, `pkg@*` rejected.
- `mcp.<name>` — when `command` invokes `npx` / `pnpm dlx` / `bunx`, the package ref carries `@x.y.z`. URL-based MCP servers should pin to a release tag in the URL.

### B. AIBOM artefact

Path convention: `sbom/aibom.cdx.json` (parallel to SBOM convention from [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md)).

Schema: CycloneDX 1.5+ with `component[].type ∈ {machine-learning-model, library, application}` for AI artefacts. Each `model` / `small_model` declared in `opencode.json` MUST have a matching `component[]` entry.

Generation: incremental extension of the existing CycloneDX pipeline ([AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md)). Tooling: `@cyclonedx/cdxgen` supports `--type ml`; integration is a build-step concern, not a paved-road file shipped by the CLI.

### C. Fitness function

[`scripts/fitness/run-aibom-completeness.ts`](../../scripts/fitness/run-aibom-completeness.ts) — Node-based, hard-fails on any floating version; soft-warns if AIBOM file is absent.

## Consequences

- `templates/opencode.json` now declares model and small_model with concrete pinned ids and empty `plugin[]` / `mcp{}` allowlists ready for consumer-project additions. Adding a plugin or MCP without an explicit version fails CI.
- **Model rotation does not require a new AgDR.** Per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) and [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md), the Plan / Exec model pair is re-evaluated continuously. The mechanical change is: edit `opencode.json`, regenerate `aibom.cdx.json`, the fitness function passes the new pin.
- **Signature verification is intentionally NOT in scope.** Trip wire: when npm Provenance attestation coverage of OpenCode plugins crosses ~50% of published packages and / or Sigstore Cosign signing of MCP servers becomes a documented standard, extend the fitness function to verify signatures.
- **AIBOM absence is soft-warn.** Consumer projects that have not yet wired AIBOM generation see a warning but still get the pin-discipline guarantee. Hard fail only on the pin side.
- The fitness function does NOT chase transitive dependencies of plugins / MCP servers — those are handled by the existing SBOM / Renovate / Trivy chain at the npm / container layer.

### Trip wires

- **Reopen** when npm Provenance / Sigstore Cosign coverage of OpenCode plugins reaches mainstream — promote signature verification from trip wire to fitness check.
- **Reopen** if CycloneDX evolves the ML-BOM schema in a way that materially changes the `component[].type` enumeration — update the fitness function.
- **Reopen** if OpenCode introduces a first-party plugin signature mechanism (currently absent per the OpenCode docs reviewed).
- **Reopen** if the [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) methodology output shifts the canonical Plan / Exec model pair — edit `model` / `small_model` and regenerate AIBOM (NOT a new AgDR per AgDR-0157 consequences).

### Token budget

McKinley innovation tokens spent: **0**. CycloneDX is the boring SBOM/AIBOM standard per [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md). OpenCode `opencode.json` is the documented declaration site. Pin discipline is universal supply-chain hygiene applied to the AI-specific surface.

## Baseline & Deviations

**Baseline:** [OWASP LLM03:2025 Supply Chain](https://genai.owasp.org/llmrisk/llm032025-supply-chain/) + [CycloneDX ML-BOM specification](https://cyclonedx.org/capabilities/mlbom/) + [NIST AI 600-1 §2.12 Value Chain](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf) + [OpenCode JSON schema](https://opencode.ai/config.json) — **Accessed:** 2026-05-13 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20260515100747/https://genai.owasp.org/llmrisk/llm032025-supply-chain/
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- `model` / `small_model` field names and value shapes (`<provider>/<id>`) match the OpenCode schema verbatim per <https://opencode.ai/config.json>.
- `plugin[]` accepts string or `[string, object]` tuple per the OpenCode schema verbatim — the fitness function handles both forms.
- CycloneDX `component[].type: "machine-learning-model"` matches the CycloneDX 1.5+ ML-BOM specification verbatim per <https://cyclonedx.org/capabilities/mlbom/>.

## Artifacts

- [templates/opencode.json](../../templates/opencode.json) — declares `model`, `small_model`, empty `plugin[]`, empty `mcp{}` (Tier-2 verification config)
- [scripts/fitness/run-aibom-completeness.ts](../../scripts/fitness/run-aibom-completeness.ts) — Tier-2 fitness function (Node-based; hard-fails on floating version; soft-warns on missing AIBOM)
- OWASP LLM03:2025 Supply Chain: <https://genai.owasp.org/llmrisk/llm032025-supply-chain/>
- NIST AI 600-1 §2.12 Value Chain and Component Integration: <https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf> <!-- # agdr-skip-url-check -->
- MITRE ATLAS AML.T0010 ML Supply Chain Compromise: <https://atlas.mitre.org/techniques/AML.T0010/> <!-- # agdr-skip-url-check -->
- MITRE ATLAS AML.T0110 AI Agent Tool Poisoning: <https://atlas.mitre.org/techniques/AML.T0110/> <!-- # agdr-skip-url-check -->
- CycloneDX ML-BOM specification: <https://cyclonedx.org/capabilities/mlbom/>
- CycloneDX 1.6 schema (AI BOM refinements): <https://cyclonedx.org/docs/1.6/json/>
- OpenCode JSON schema (`model`, `small_model`, `plugin`, `mcp`): <https://opencode.ai/config.json>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0110](AgDR-0110-renovate-as-dependency-update-tool.md), [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md), [AgDR-0140](AgDR-0140-trivy-as-container-image-scanner.md), [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md), [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md).
