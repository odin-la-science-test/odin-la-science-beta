---
id: AgDR-0163
timestamp: 2026-05-13T17:50:00Z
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
    sha256: 41b2cf2f1e06280fd65b50efef6f219797c364914c4d4b27ca3fa546e8a47aa0
---

# AI agent secret-handling rules: reference don't inline, redact tool output, warn on prompt secret

> In the context of a paved-road where AI agents read repo files and execute tool calls, facing the risk of secrets leaking into agent context or transcripts, I decided three rules — reference don't inline, redact tool output, warn on prompt mentions — codified in AGENTS.md, to achieve mechanical secret-handling discipline, accepting rules are honor-system without runtime enforcement.

## Context

- This AgDR fills the **prompt-level residual** of OWASP LLM02:2025 mitigation after every mechanisable and generally-applicable rule has been routed to its proper AgDR per [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rules 9 and 10. The filter outcomes for OWASP LLM02 mitigations:

 | OWASP LLM02:2025 mitigation | Filter outcome |
 |---|---|
 | Data sanitization | **Partially kept**: tool-output redaction (in-prompt) survives; structural input sanitization is mechanical and lives in [AgDR-0139](AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md) (TruffleHog) and [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) (LiteLLM redaction surface). |
 | Strict input validation | **Rejected — rule 9**: mechanical, scope of [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md) (ASVS L2) + [AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod). |
 | Least-privilege access | **Rejected — rule 9**: mechanical, scope of [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL + RLS) + [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) (agent-side). |
 | User education / opt-out | **Kept**: in-prompt warn-on-secret discipline is the prompt-level expression of this mitigation. |
 | Federated learning / differential privacy / homomorphic encryption | **Rejected — rule 10**: general ML / cryptography concerns, not AI-coding-agent-specific in our context. |
 | Tokenization / redaction | **Partially kept**: in-prompt redaction of tool output survives; production-data tokenization is mechanical and lives in product-feature AgDRs outside the paved-road scope. |
 | OWASP API8:2023 secure configuration | **Rejected — rule 10**: general AppSec, scope of [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md). |

- Three rules survive both filters and form this AgDR.
- The chosen rules are behavioural complements to the architectural stack. **Order of defence**: OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) → typed runtime retrieval ([AgDR-0069](AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md)) → pre-commit / CI scan ([AgDR-0139](AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md)) → agent `.env*` edit deny ([AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md)) → LLM-provider redaction ([AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md)) → **prompt-level rules (this AgDR)**.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **3 behavioural rules in AGENTS.md after double filter (chosen)** | Each rule sourced (OWASP LLM02 + ATLAS AML.T0055/0057 + NIST §2.4); rules survive both AgDR-0159 filters; complements existing mechanical gates without duplication | Cannot enforce at runtime — depends on agent compliance |
| Full secret-handling AgDR (vault + scan + redaction + prompt rules) | Single source of truth for secrets | Massively duplicates AgDR-0105 + 0069 + 0139 + 0162 + 0174; violates AgDR-0159 rule 9 (mechanical priority) and Tip 5 (one decision per AgDR) |
| Encode rules in `opencode.json` (extend `permission`) | Mechanical | Most desired rules (redact tool output, warn on prompt secret, reference-don't-inline) are not expressible as path / command globs; OpenCode schema does not currently expose a redaction hook |
| Rules in a separate file `.opencode/secrets.md` | OpenCode-internal cleanliness | Splits agent-facing rules from the `AGENTS.md` portability layer — Codex / Cursor / Copilot consumers would miss them |

## Decision — the 3 rules

Adopted because the Y-statement above identifies these three as the prompt-level residual of OWASP LLM02 surviving the AgDR-0159 double filter — mechanical mitigations live in AgDR-0105/0069/0139/0162/0174.

Embedded as `## Secret handling` section in `templates/AGENTS.md`.

| # | Rule | LLM-specific failure mode | Source |
|---|---|---|---|
| 1 | **Never inline secret values** in code, comments, commits, replies, or PR descriptions. Always reference secrets via the paved-road secrets stack: [`OVH Secret Manager`](docs/agdr/AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (vault) + [`nestjs-config + zod`](docs/agdr/AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md) (typed retrieval at runtime). If asked to "use" or "include" a secret, emit the **reference** (e.g. `env.MY_TOKEN` or `vault://path/to/secret`), never the plaintext. | LLM context as exfiltration vector (ATLAS AML.T0057). Once a secret enters the model's context, the LLM-provider audit trail, telemetry, training-feedback pipelines, and any downstream tool output are potential leakage surfaces. | OWASP LLM02:2025 *Sensitive Information Disclosure*; ATLAS AML.T0057. |
| 2 | **Redact secret-shaped values in tool output** when echoing back to the user. If the output of a tool (e.g. `printenv`, `cat ~/.aws/credentials`, `kubectl get secret … -o yaml`, OAuth callback URL) contains values matching common secret patterns (API key, JWT, `password=`, `BEGIN PRIVATE KEY`, `xoxp-`, `sk-`, `ghp_`, `AKIA*`, `AIza*`, `sk_live_*`, etc.), reproduce the value as `[REDACTED]` in your reply. Gateway-level redaction at the LiteLLM proxy (per AgDR-0174 extension) is **not yet shipped**, so this in-prompt rule is the active defence today; it becomes belt-and-braces once that mechanical layer lands. | Confabulation + sycophancy chain — an agent asked "show me the env" or "what's in this secret?" often dutifully echoes the full output verbatim, leaking secrets into the conversation transcript, which may be persisted, shared, or used as training feedback. | OWASP LLM02:2025 mitigation *"Data sanitization"*; NIST AI 600-1 §2.4 *Data Privacy*. |
| 3 | **Warn on secret in prompt; treat as compromised.** If the user's prompt contains a value matching a secret pattern, surface the detection explicitly in your reply, recommend rotating the secret, and refuse to silently use it. Pretending it didn't happen is the failure mode. | Once a real secret reaches LLM context — even by user accident — the audit-trail premise of the secrets stack is broken; silently consuming it ratifies the leak. | OWASP LLM02:2025 mitigation *"User education / opt-out"*; ATLAS AML.T0055 *Unsecured Credentials*. |

## Consequences

- `templates/AGENTS.md` gains a `## Secret handling` section of ~14 lines. Presence verified by Tier-1 git-diff against the template at sync time.
- The three rules ship to every consumer project via `spr init` / `spr sync`.
- **Architectural mitigations remain primary.** This AgDR adds the prompt-level discipline on top of OVH Secret Manager + TruffleHog + LiteLLM + the agent-side `.env*` edit deny. None of the four mechanical layers is replaced or weakened.
- **Future redaction at the LiteLLM gateway** ([AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) extension when shipped) will close the residual gap on rule 2 (tool-output redaction in transit); the in-prompt rule then becomes belt-and-braces rather than sole defence.
- **Rule 2's pattern list is intentionally non-exhaustive.** It captures the most common 2026 secret formats (API keys, JWT, generic `password=`, common provider-specific prefixes). Extending it is a maintenance trip wire, not a re-decision.

### Trip wires

- **Reopen** if OpenCode ships a documented redaction hook (input-side or output-side) — migrate from prompt-rule to mechanical hook per AgDR-0159 rule 9.
- **Reopen** if a new common secret pattern enters widespread use that materially differs from the listed prefixes (e.g. new provider IDs surfacing post 2026-Q2).
- **Reopen** if LiteLLM ships first-class request-body PII / secret redaction (the gateway pattern in AgDR-0174 has hooks for this) — rule 2 then degrades to a backup.

### Token budget

McKinley innovation tokens spent: **0**. Each rule is sourced to OWASP LLM Top 10 2025 + MITRE ATLAS + NIST AI 600-1. The structural choice (three rules in `AGENTS.md`, architectural mitigations delegated) is a mechanical application of the AgDR-0159 double filter to the OWASP LLM02 mitigation list.

## Baseline & Deviations

**Baseline:** [OWASP Top 10 for LLM Applications 2025 — LLM02:2025 Sensitive Information Disclosure](https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/) + [MITRE ATLAS AML.T0057 LLM Data Leakage](https://atlas.mitre.org/techniques/AML.T0057/) + [NIST AI 600-1 §2.4 Data Privacy](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf) — **Accessed:** 2026-05-13 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20260416162038/https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- Rule 1 (*never inline secret values*) maps to OWASP LLM02:2025 mitigation *"Data sanitization"* in its prompt-level form and to the ATLAS AML.T0057 framing of LLM context as exfiltration vector.
- Rule 2 (*redact secret-shaped values in tool output*) maps to OWASP LLM02:2025 mitigation *"Tokenization / redaction"* and to NIST AI 600-1 §2.4 Data Privacy *"PII minimization"* in its prompt-level expression.
- Rule 3 (*warn on secret in prompt; treat as compromised*) maps to OWASP LLM02:2025 mitigation *"User education / opt-out"* and to ATLAS AML.T0055 *Unsecured Credentials*.

## Artifacts

- [templates/AGENTS.md](../../templates/AGENTS.md) — `## Secret handling` section is the canonical artefact (Tier-1)
- OWASP LLM02:2025 Sensitive Information Disclosure: <https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/>
- MITRE ATLAS AML.T0055 Unsecured Credentials: <https://atlas.mitre.org/techniques/AML.T0055/> <!-- # agdr-skip-url-check -->
- MITRE ATLAS AML.T0057 LLM Data Leakage: <https://atlas.mitre.org/techniques/AML.T0057/> <!-- # agdr-skip-url-check -->
- NIST AI 600-1 Generative AI Profile (PDF): <https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf> <!-- # agdr-skip-url-check -->
- GitHub secret-scanning patterns (rule 2 supporting evidence): <https://docs.github.com/en/code-security/secret-scanning>
- ETH Zurich AGENTS.md study (over-instruction evidence — kept this AgDR narrow): <https://arxiv.org/abs/2602.11988>
- Cross-references: [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md), [AgDR-0139](AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md), [AgDR-0069](AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md), [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md), [AgDR-0161](AgDR-0161-adversarial-input-discipline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md).
