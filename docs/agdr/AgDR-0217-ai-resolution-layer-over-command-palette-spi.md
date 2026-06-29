---
id: AgDR-0217
timestamp: 2026-06-01T10:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: Proprietary
license_osi: false
cost_model: paid-only
cost_exception_reason: The resolution layer depends on paid LLM inference (Anthropic / OpenRouter), but cost is bounded by the existing LiteLLM budget baseline (AgDR-0174) and is opt-in — only natural-language (`ask`) input incurs an LLM call; the deterministic `>` / `@` / `#` paths cost zero.
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-06-01
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/ai-resolution-layer-over-command-palette-spi.md
---

# AI / natural-language resolution layer over the command-palette federated provider SPI (`ask` mode)

> In the context of a multi-module shell with a Cmd+K palette (AgDR-0201), facing AI-primary versus AI-assisted, I decided an `ask` mode resolving natural language into the already-declared commands / providers via LLM tool-use under the user's authorization, to keep determinism and auditability, accepting per-query LLM cost and a human confirm-gate on sensitive actions.

## Context

- [AgDR-0201](AgDR-0201-command-palette-cmd-k-federated-provider-spi-shell-search.md) established the Cmd+K palette as the canonical shell surface: deterministic commands (`>`), entities (`@`), tags (`#`), federated per-module via a provider SPI. The open question it does **not** answer: when AI enters the shell, is it the **primary** surface (open-domain, Google-style "all-AI") or a **layer over** the deterministic surface?
- The open-domain framing does not transfer. A web search engine has no structured action space, so AI *is* the only interface. A multi-module shell is the opposite: it already has a structured space of declared commands, typed entities, and a search SPI. Where structure exists, a non-deterministic primary surface forfeits the structure's value.
- For a LIMS consumer the constraint is hard: regulated, audited workflows (ELN double-signature, OOS validation, versioned SOP — the consumer-local quality/ELN decisions) cannot have a hallucinating surface as the **system of record**. The action of record must be deterministic and reproducible.
- The palette already filters offered actions by the **current user's authorization** (module-access keys + guest access). Any AI layer must inherit that filter, never widen it.
- The mechanical pieces already exist on the paved road: LLM traffic is brokered server-side by LiteLLM with budget + redaction ([AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md)); an MCP baseline exists ([AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md)); authorization is CASL + Postgres RLS ([AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md)); agent tool-permission discipline is set ([AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md)). What is missing is the **resolution-layer policy** that wires natural language onto the declared SPI without breaking determinism or authz.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — `ask` mode: LLM tool-use resolves NL → one already-declared command / provider, executed deterministically, under the user's authz, with a human confirm-gate on sensitive actions (chosen)** | Reuses the 0201 SPI verbatim; deterministic execution + audit trail intact; instant `>`/`@`/`#` path unchanged (zero added latency/cost); removes the "must know the feature's name" wall; OWASP-LLM06-aligned guardrails; 0 innovation tokens (tool-use + command palette are both mainstream) | Per-NL-query LLM cost; per-module SPI authoring discipline must hold or coverage erodes; data egress to the LLM boundary needs GDPR handling |
| B — AI as the **primary** surface (NL replaces the palette as the main entry) | One conversational entry; lowest "what do I type" friction | Non-deterministic system-of-record — unacceptable in a regulated/audited domain; breaks the instant deterministic path; kills the "direct" latency promise; per-keystroke inference cost + sovereignty exposure |
| C — Keep the palette deterministic-only, no AI | Zero new cost / egress / surface | Leaves the "must know the name" wall standing; no cross-module synthesis; forfeits the differentiator |
| D — Bolt a separate AI chatbot **beside** the palette (two surfaces) | Clean separation of concerns | Splits the "one shortcut" mental model; duplicates auth + navigation plumbing; the chatbot cannot reuse the declared command/provider SPI, so it re-implements actions outside the audited path |

## Decision

Chosen: **Option A — an `ask` resolution layer over the federated SPI**, because LLM tool-use is precisely a mechanism for mapping a natural-language request onto a *declared* set of actions that the **application** then executes — not an autonomous agent. Adopting it as the resolution engine keeps every action deterministic and auditable (the AI chooses, the existing command code runs), preserves the instant deterministic path for known inputs, removes the only remaining friction (knowing the action's name), and reuses the SPI + authz + LiteLLM the paved road already provides. The agency risk is bounded by adopting OWASP LLM06's guardrails (least privilege, human-in-the-loop, per-user context) verbatim.

### The policy

1. **Surface.** `ask` is a **fourth palette mode** (natural language), alongside `>` `@` `#`. The deterministic prefixed paths are unchanged and incur **zero LLM cost** — `ask` fires only on free-form natural-language input.
2. **Resolution input is authz-scoped.** The model receives only the commands and providers the **current user is authorized for** — filtered exactly as the palette filters today — and returns a **structured** choice via strict tool-use: `kind ∈ { command, search, compare, answer, clarify }`. No free-form action is ever emitted. For **catalog retrieval / compare** (`search` or `compare` over a reference-data provider — e.g. "show the fiche of X", "compare X and Y"), the resolver emits the **typed query + the candidate entity IDs only**, never the catalog row content; the **application** fetches and renders the structured result (a record fiche, or a deterministic field-by-field diff for `compare`). The row content therefore need not enter the model prompt, so retrieval/compare composes cleanly with any per-consumer egress binding.
3. **The LLM is a translator, never the authority.** The resolved command runs through the **same code path as a manual click**; the backend **re-enforces** authorization (CASL + RLS, AgDR-0135) at execution. A resolution the user is not entitled to is rejected by the backend regardless of what the model returned (no confused-deputy escalation — OWASP LLM06).
4. **Sensitive / high-impact actions are prepared-not-executed.** Any action that mutates audited state (ELN signature, OOS validation, deletion) is opened **pre-filled** for a human to confirm; the resolver never auto-executes it (OWASP LLM06 human-in-the-loop).
5. **Clarify, don't guess.** On under-specified intent the resolver returns `kind: clarify` and asks; it does not fabricate parameters (strict tool-use + the model's documented clarify-on-missing-parameter behaviour).
6. **`answer` is grounded.** Q&A / cross-module synthesis answers **only** over data returned by the user's authorized providers, with source links back to entities; no ungrounded claims. **The answer therefore needs a persistent, link-capable surface — render it in a panel / result region, never an ephemeral toast (a toast cannot carry the source links or a multi-line answer).**
7. **Egress is bounded — and for the sovereignty path, eliminated.** The NL query + context cross only the **LiteLLM** boundary (redaction, AgDR-0174). For EU sovereignty the resolver routes to the **self-hosted EU upstream** (Mistral model [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) + Ollama engine [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md)), so the query never leaves the perimeter; cloud upstreams remain available where sovereignty is not required. Respects the GDPR-aware posture (AgDR-0206); context minimized per provider.

## Consequences

- **Strengthens the "one shortcut" promise.** The user no longer needs to know a feature's name — describing intent is enough — while the deterministic path keeps its zero-latency, zero-cost behaviour for known inputs.
- **Audit trail intact.** Because execution flows through the existing command/provider code, the audited action is identical whether triggered by click, prefix, or `ask`.
- **Small new surface.** Reuses SPI (0201), authz (0135), gateway (0174) — the net-new code is the `ask` mode + a server-side `resolve` endpoint, not a parallel action stack.
- **Catalog retrieval/compare stays app-side.** Because `search`/`compare` resolutions carry only the typed query + entity IDs, the structured result (fiche / field-by-field diff) is computed and rendered by the application, not the model — a deterministic, independently-useful capability that works **even without the LLM** (the NL phrasing is only the front door), and that keeps reference-data content out of the prompt. A consumer with a data-residency / egress binding (e.g. an EU-sovereignty constraint) inherits this property for free.
- **Recurring cost.** Each `ask` query is an LLM call, bounded by the AgDR-0174 budget baseline; opt-in by construction.
- **GDPR / sovereignty tension (resolved).** The consumer's positioning rests on EU data sovereignty; sending lab-data context to a cloud LLM provider was in tension with it. **Resolved** by routing the `ask` resolver to the **self-hosted EU upstream** (Mistral [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) + Ollama [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md)) behind LiteLLM, so lab-data context stays inside the perimeter; redaction + per-provider context minimization still apply for any cloud fallback.
- **Authoring discipline becomes load-bearing.** "Everything reachable from Cmd+K" holds only if every module declares its provider + commands. This triggers a minimal **rewrite-over of AgDR-0201** to (a) add `ask` to its prefix list and (b) harden its per-module provider-authoring trip-wire into an enforced checklist item.
- **Deferred (out of scope here):** the per-data-layer egress concern is now largely fulfilled by the self-host upstream ([AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md)/[AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md)); the consumer-specific confirm-gated action list remains folded into the consumer's LIMS-quality / ELN-lifecycle decisions; and **autonomous multi-step chaining** (composing several commands from one phrase) — revisit only on usage evidence.

## Baseline & Deviations

**Baseline:** [Anthropic — Tool use with Claude (overview)](https://platform.claude.com/docs/en/docs/build-with-claude/tool-use/overview) — **Accessed:** 2026-06-01
**Archived:** https://web.archive.org/web/20251228043841/https://platform.claude.com/docs/en/docs/build-with-claude/tool-use/overview
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Execution locus | Client **or** server tools; the agentic loop may chain calls autonomously | Client-side execution only; a single resolve step → one declared command/provider; no autonomous chaining (deferred) | Determinism + auditability in a regulated domain |
| Tool set | Whatever tools the developer passes in `tools` | The tools = the **current user's** authorized commands + providers, filtered by module-access | Inherit, never widen, the user's authz (OWASP LLM06 least-privilege) |
| High-impact actions | The application executes the returned `tool_use` | Sensitive actions are prepared-not-executed; a human confirms | OWASP LLM06 human-in-the-loop |
| Ambiguity | Model may guess parameters (esp. smaller models) | `kind: clarify` — ask, never fabricate parameters | Scientific correctness |
| Schema | `strict: true` optional | `strict: true` mandatory on the resolution tool | Guarantee conformance to the declared command schema |

## Artifacts

- This AgDR; its conformance checklist `fragments/checklists/ai-resolution-layer-over-command-palette-spi.md`
- [Anthropic — Tool use with Claude (overview)](https://platform.claude.com/docs/en/docs/build-with-claude/tool-use/overview) — `vendor-docs` — the NL → declared-action → app-executes mechanism ("Claude … returns a structured call that your application executes")
- [OWASP — LLM06:2025 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) — `standards-body` — least-privilege, human-in-the-loop for high-impact actions, per-user execution context
- [Visual Studio Code — Extension API contribution points (`contributes.commands`)](https://code.visualstudio.com/api/references/contribution-points) — `vendor-docs` — the command-palette surface baseline inherited from AgDR-0201
- Related AgDRs: [AgDR-0201](AgDR-0201-command-palette-cmd-k-federated-provider-spi-shell-search.md) (palette surface — to be rewritten for `ask`), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) (LLM gateway + budget + redaction), [AgDR-0172](AgDR-0172-mcp-servers-baseline-context7-default-with-tier-b-opt-in.md) (MCP baseline), [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (authz re-enforcement), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) (tool-permission discipline), [AgDR-0206](AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md) (GDPR-aware LLM posture)
