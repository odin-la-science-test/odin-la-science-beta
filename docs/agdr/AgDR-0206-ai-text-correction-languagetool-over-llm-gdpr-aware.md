---
id: AgDR-0206
timestamp: 2026-05-29T03:30:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: modern
boring_exception_reason: |
  Running a self-hosted LLM as the DEFAULT text corrector (rather than the boring rule-based
  LanguageTool) spends one McKinley innovation token: it puts model serving on the SRE surface
  for a feature a rule engine could partly cover. Three paragraphs of pain, accepted because:
  (a) the product mandate is EU model + data sovereignty AND correction quality above what a
  rule engine delivers — LanguageTool was judged "not good enough" by the product owner;
  (b) self-hosting (AgDR-0219) keeps zero data egress, the exact property that originally made
  LanguageTool attractive, while raising quality to LLM level and keeping zero per-token cost;
  (c) the engine + model are the boring incumbents (Ollama + Mistral) and the whole path is
  Unleash-gated default-off, so the token is reversible. The rule-based path (LanguageTool) is
  NOT retained — it was removed from the code; there is no fallback. When no gateway is
  configured, correction is simply unavailable (ServiceUnavailable).
synthesis_kind: standard-adoption
user_validated_date: 2026-06-02
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/ai-text-correction-languagetool-over-llm-gdpr-aware.md
---

# AI text correction — self-hosted EU LLM (Mistral, no data egress) as the SOLE corrector, gated via feature flag (rule-based LanguageTool removed, cloud LLM rejected)

> In the context of SaaS long-text fields needing grammar/spelling help under an EU-sovereignty constraint, facing rule-based versus LLM correction, I decided a self-hosted EU LLM (Mistral, zero egress) as the SOLE AI text corrector over rule-based LanguageTool (removed — weaker quality, extra self-hosted service) and cloud LLM (rejected — egress), gated via Unleash, accepting that correction is simply unavailable (no fallback) when the gateway is not configured, to keep customer text inside the EU perimeter while raising quality above what a rule engine delivers.

## Context

- Any SaaS with rich-text fields (notes, comments, documents, messages, …) faces demand for **AI-assisted grammar/spelling correction**. Three architectural families exist:
  - **Rule-based** (LanguageTool) — deterministic, self-hostable, no egress, but **narrow** correction scope (misses context-dependent errors, no rewording).
  - **Cloud LLM** (OpenAI, Anthropic, Mistral La Plateforme) — best quality, but **data egress** to a third party, GDPR Article 28/32 exposure.
  - **Self-hosted LLM** (Mistral on Ollama, EU infra) — LLM-quality correction **with zero egress** and zero per-token cost, at the price of running inference yourself.
- For OLS's positioning — European research / lab data, sovereignty-first — the binding constraints are **no egress** AND **correction quality above rule-based**. LanguageTool satisfies the first but the product owner judged its quality insufficient ("pas terrible"); cloud LLM satisfies quality but breaks egress.
- The self-host path resolves both: [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) (Mistral model) + [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md) (Ollama engine behind LiteLLM) make LLM-quality correction available **inside the SaaS perimeter** with zero egress — i.e. the self-hosted LLM is zero-egress AND higher quality, so LanguageTool's one advantage (no egress) is fully subsumed while its disadvantage (narrow scope) is not. **LanguageTool has therefore been removed from the code entirely**: it is no longer wired even as an optional first-pass.
- There is **no rule-based fallback**: when no LiteLLM gateway is configured the correction endpoint returns `ServiceUnavailable` rather than degrading to a weaker engine.
- Gating mechanism reused from [AgDR-0148](AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md) (Unleash). Provider gateway from [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Self-hosted EU LLM (Mistral via AgDR-0218/0219) as the SOLE corrector; per-field opt-out; no fallback (chosen)** | LLM-quality correction with **zero data egress** (sovereignty preserved); zero per-token cost; runs on EU infra; per-field `noAi`/level control retained; Unleash-gated so disablable if it strains the box; single code path — no dual-engine dedup/maintenance | Self-host inference infra + SRE burden (AgDR-0219); CPU latency until a GPU node; quality bounded by the self-hostable model size; correction is unavailable (no degraded mode) when the gateway is down/unconfigured |
| B — LanguageTool (rule-based, self-hosted) — as default OR as an optional first-pass (**rejected / retired, removed from code**) | Deterministic, instant, zero CPU/LLM cost, zero egress | Rule-based, **weaker quality** (no context/rewording) — judged insufficient by the product owner; an **extra self-hosted service to run** for a path the zero-egress LLM already covers; **superseded by the self-hosted LLM, which is zero-egress AND higher quality** — so it carried operational cost with no remaining advantage. Removed from the code rather than retained as a fallback. |
| C — Cloud LLM (always-on, e.g. OpenAI/Anthropic) | Maximum quality; minimal infra | Every edit egresses to a US provider — breaks the EU-sovereignty mandate; per-character API cost; vendor lock-in |
| D — No AI correction (browser spellcheck only) | Zero infrastructure | Loses competitive parity; falls back to browser-default UX |
| E — Hybrid: rule-based first-pass + LLM enrich | Best of both, in theory | 2× latency + infra; dedup logic; "best of both" usually combines both anti-patterns; moot once LanguageTool is removed |

## Decision

Chosen: **Option A — self-hosted EU LLM (Mistral) as the SOLE AI text corrector, gated via Unleash, with per-field opt-out and no fallback**, because the product mandate is **EU sovereignty AND quality above rule-based**, and only a self-hosted LLM satisfies both: it delivers context-aware correction at **zero data egress** (the property that originally justified LanguageTool) and **zero per-token cost**, on EU infrastructure. Because the self-hosted LLM is **zero-egress AND higher quality**, LanguageTool retained no advantage to justify its operational cost — it has been **removed from the code** (not even kept as a rule-based first-pass or fallback). Cloud LLM is rejected because egress to a US provider is the exact posture the mandate forbids.

1. **Sole corrector = self-hosted Mistral**, served via [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md) behind the LiteLLM gateway, reached through `ai.service.correctViaLlm` when the `ai-text-correction` Unleash flag is on.
2. **Zero egress preserved**: inference is on EU (OVH France) infra; no customer text leaves the perimeter — the model runs on the OLS VPS.
3. **No fallback**: if **no LiteLLM gateway is configured** (or it is unreachable), the correction endpoint returns **`ServiceUnavailable`**; there is **no rule-based degraded mode**. Correction is either LLM-quality or unavailable.
4. **Per-field opt-out** retained: fields marked `noAi: true` (patient name, biosample id, sensitive draft) skip AI correction entirely.
5. **Kill-switch retained**: the `ai-text-correction` Unleash flag (per [AgDR-0148](AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md)) disables the feature globally; it stays off until CPU latency on the shared VPS is acceptable. Escalation path is the GPU node (AgDR-0219 trip-wire), not a non-EU model (AgDR-0218 trip-wire) and not a reinstated rule engine.

### Per-field config

```typescript
interface RichTextFieldConfig {
  language: string;          // BCP 47 (e.g. 'en', 'fr-FR')
  correctionLevel: 'off' | 'llm';  // default: 'llm' (self-hosted) — no rule-based level
  noAi?: boolean;            // true = never send to AI
}
```

- `'off'` — browser default only.
- `'llm'` — self-hosted Mistral (the only AI level), via the Unleash flag + AgDR-0219 engine; `ServiceUnavailable` if the gateway is absent.
- `noAi: true` — never send the field to the AI corrector.

## Consequences

- **Sovereignty by construction**: the sole correction path no longer trades quality for egress — both are satisfied on EU infra (the model runs on the OLS VPS). The GDPR Article 28 processor-agreement burden of cloud LLM is avoided.
- **No fallback / availability is binary**: with LanguageTool removed there is **no rule-based degraded mode**. When the LiteLLM gateway is absent or down, correction returns `ServiceUnavailable` — callers must handle the feature simply being off. This is an accepted trade for a single, sovereign, higher-quality code path.
- **Cost**: zero marginal per-token cost; fixed self-host infra only.
- **One fewer service**: removing LanguageTool removes a self-hosted service (and its rule packs / JVM footprint) from the SRE surface; the only inference dependency is the AgDR-0219 engine.
- **Composes with** [AgDR-0148](AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md) (Unleash kill-switch) + [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) (LiteLLM gateway) + [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md)/[AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md) (model + engine).
- **Trip-wires:** (a) **CPU latency** — if self-hosted correction is too slow on the shared VPS, keep the `ai-text-correction` flag off (correction unavailable) until the GPU node lands — there is no rule-based path to fall back to; (b) **quality regression** — escalate to Mistral Small (GPU) before any non-EU model; (c) **per-domain vocabulary** — fine-tune / prompt the model for medical/legal/scientific terms; (d) **DPIA refresh** per [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) when the AI correction flag is enabled in production.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-02
**Alignment:** N/A

**Justification:** Architecture-selection AgDR across three correction families (rule-based, cloud LLM, self-hosted LLM) under an EU-sovereignty constraint. There is no single upstream "how to choose a text-correction engine for a sovereign SaaS" specification to align against — the decision synthesizes the no-egress + quality-above-rule-based constraints against the three families and lands on the self-hosted LLM as the sole corrector. The adopted artefacts (Mistral, Ollama) are documented in their own AgDRs or in Artifacts; LanguageTool is the rejected/retired family, removed from the code.

## Artifacts

- This AgDR; its conformance checklist [`fragments/checklists/ai-text-correction-languagetool-over-llm-gdpr-aware.md`](../../fragments/checklists/ai-text-correction-languagetool-over-llm-gdpr-aware.md) (filename retains the AgDR-0206 slug; the AgDR number is the canonical id)
- `ai.service.correctViaLlm` — the sole correction entrypoint (self-hosted Mistral via the LiteLLM gateway); returns `ServiceUnavailable` when no gateway is configured
- [Mistral — Introducing Mistral 3 (self-hostable EU open-weight models)](https://mistral.ai/news/mistral-3/) — `vendor-blog` — the sole-corrector model family
- [LanguageTool — Developer documentation](https://languagetool.org/dev) — `vendor-docs` — the **rejected / retired** rule-based option (removed from the code; listed for historical context only)
- [CNIL — Artificial Intelligence guidance](https://www.cnil.fr/en) — `standards-body` — French DPA reference for the egress constraint
- [EDPB — European Data Protection Board](https://www.edpb.europa.eu/edpb_en) — `standards-body` — EU data-protection reference
- Related AgDRs: [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) (model), [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md) (engine), [AgDR-0148](AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md) (Unleash), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) (gateway), [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) (GDPR), [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) (BCP 47)
