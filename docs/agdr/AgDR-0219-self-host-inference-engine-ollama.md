---
id: AgDR-0219
timestamp: 2026-06-02T12:30:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: modern
boring_exception_reason: |
  Self-hosting customer-facing LLM inference spends one McKinley innovation token: it adds an
  inference engine + model serving to the SRE surface that the managed-API path (AgDR-0174)
  deliberately avoided. Three paragraphs of pain, accepted because: (a) EU model + data
  sovereignty is a hard product constraint for OLS research/lab data, unattainable with US/CN
  managed APIs; (b) zero marginal per-token cost at the projected customer-facing volume;
  (c) Ollama is the boring incumbent engine (one-command, CPU-capable, OpenAI-compatible), so
  the operational novelty is bounded to "run a known engine on our own box", not a bespoke
  stack — and the whole feature is Unleash-gated (default-off), making the token reversible.
synthesis_kind: standard-adoption
user_validated_date: 2026-06-02
user_validated_by: Gabriel Mille
operational_surface:
  - tool: ollama
    locator: "docker compose service `ollama`; model exposed via LiteLLM alias on http://litellm:4000/v1"
    inspect: "is the Ollama service up, the Mistral model pulled + loaded, and responding under the latency budget"
verifications:
  - subject: deployment
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/self-host-inference-engine-ollama.md
---

# Self-hosted inference engine — Ollama (CPU-now, OpenAI-compatible) behind LiteLLM, with a vLLM trip-wire for the GPU node

> In the context of OLS self-hosting customer-facing AI inference (model per [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md)) on EU infrastructure for sovereignty and zero per-token cost, facing which inference engine to run, I decided Ollama (CPU-capable, OpenAI-compatible) behind the existing LiteLLM gateway, with a vLLM trip-wire for the future GPU node, accepting lower throughput than GPU-grade serving on the current CPU VPS.

## Context

- [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) picked **Mistral** as the customer-facing self-hosted model. This AgDR is its sibling: the **serving engine**. It is the self-host twin of [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) (which bundles the cloud engine LiteLLM + the managed providers) — here the bundle is the local engine + the local model serving, added as a **third upstream behind the same LiteLLM gateway**.
- The current production VPS is **CPU-only** (12 vCPU, 45 GB RAM, **no GPU**); a dedicated GPU node is a later phase. The engine must run acceptably on CPU now and migrate to GPU without changing the consumer API.
- Consumers ([AgDR-0206](AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md) correction, [AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) Cmd+K) already speak the **OpenAI-compatible** LiteLLM endpoint; the engine must expose that surface so the switch is a config change, not an app rewrite.
- The Cmd+K resolver ([AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md)) requires **strict structured output** — the engine must enforce a JSON schema.
- This decision **flips the load-bearing scope statement of [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md)** ("Zero customer-facing inference in v1"), which is rewritten in the same change to reference this AgDR.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Ollama now (CPU), behind LiteLLM, vLLM trip-wire for GPU (chosen)** | Boring incumbent for self-hosting; one-command setup, automatic GGUF quantization, **runs on CPU or GPU**; OpenAI-compatible API → drops behind LiteLLM with no app change; supports **JSON-schema structured output** (covers the Cmd+K strict resolver) | Subset-of-OpenAI API; low concurrency (queues under load) — acceptable for gated v1, not for scale; CPU latency on prefill |
| B — vLLM now | 3–9× throughput, continuous batching, production-grade | **No CPU inference** — needs a GPU the current VPS lacks; over-dimensioned for the CPU phase |
| C — llama.cpp direct | Max low-level control on CPU; smallest footprint | More plumbing to expose an OpenAI-compatible + schema-constrained endpoint behind LiteLLM; reinvents what Ollama wraps |
| D — Keep cloud only (status quo 0174) | Zero new infra | Per-token cost + US-provider egress — the posture the sovereignty mandate ([AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md)) rejects |

## Decision

Chosen: **Option A — Ollama behind LiteLLM, vLLM trip-wire for the GPU node**, because the engine must run on the **current CPU-only VPS** while exposing the **OpenAI-compatible + JSON-schema** surface the consumers already use, and Ollama is the documented boring default for exactly that ("if unsure, start with Ollama") — CPU-or-GPU, one-command, schema-constrained output for the Cmd+K resolver. vLLM wins on throughput but **cannot do CPU inference**, so it is recorded as the **trip-wire** for when the dedicated GPU node lands (the consumer API is unchanged across that migration). The whole path is **Unleash-gated, default-off**, so it can be disabled the moment it strains the shared box, pending the GPU.

### Wiring

1. **Engine:** Ollama (MIT) as a Docker Compose service, pulling the [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) Mistral model (mistral-nemo quantized on CPU). `OLLAMA_KEEP_ALIVE=-1` keeps it resident (see Consequences §Latency).
2. **Gateway:** registered as a **third upstream** in the LiteLLM `model_list` ([AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md)) — same `http://litellm:4000/v1` endpoint, same budget/attribution/Prometheus plumbing.
3. **Gating:** reached only when the relevant Unleash flag is on (`ai-text-correction-llm` for 0206; the `ask` flag for 0217). Latency on the CPU box was **validated acceptable 2026-06-02** (see Consequences §Latency); the flags stay default-off as a contention escape hatch, no longer pending validation.
4. **GPU trip-wire:** when the dedicated EU GPU node is provisioned, swap the engine to **vLLM** (guided decoding for structured output) and point the same LiteLLM alias at it — no consumer change.

## Consequences

- **Sovereignty:** customer-facing inference runs entirely on EU (OVH France) infra; no US/CN egress in the gated path.
- **Cost:** zero marginal per-token cost; fixed infra only.
- **0174 scope flip:** "Zero customer-facing inference in v1" is no longer true; 0174 is rewritten to add the self-host upstream and cross-link here. The previously-rejected "self-host vLLM on OVH GPU" option is partially adopted (Ollama now, vLLM at GPU).
- **Latency (measured 2026-06-02, mistral-nemo on the CPU box):** ~5–10 s **warm** for both the correction and the Cmd+K resolver — acceptable for the gated interactive paths. A **cold model load is ~120 s** (≈8 GB into RAM), which blows the 60 s reverse-proxy timeout on the first request after an idle eviction (default `keep_alive` 5 min). Mitigated by **`OLLAMA_KEEP_ALIVE=-1`** (the model stays resident; ≈8 GB fits the box) plus a **45 s no-retry client budget** on the consumers (the default 15 s fetch timeout aborted the warm call and the 2 retries re-ran the generation). Still slower than GPU-grade serving — the default-off Unleash gate + the vLLM/GPU trip-wire remain the escape hatch.
- **Contention risk:** the engine shares the box with API + Postgres + Valkey + Caddy; saturating cores during generation can starve the app. Mitigated by gating + a future dedicated node.
- **Structured-output dependency:** the Cmd+K strict resolver relies on Ollama's JSON-schema `response_format`; if it proves insufficient, fall back to llama.cpp GBNF grammars / vLLM guided decoding.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-02
**Alignment:** N/A

**Justification:** Stack-composition AgDR that adds a self-hosted engine (Ollama) + local model serving as a third upstream to the existing LiteLLM gateway (AgDR-0174). There is no upstream canonical "self-hosted EU inference engine for a SaaS" specification to align against — the composition is our synthesis driven by the CPU-now/GPU-later hardware constraint + the OpenAI-compatible + JSON-schema requirement of the existing consumers. Each tool's own documentation (Ollama, vLLM, LiteLLM) is cited in Artifacts.

## Artifacts

- This AgDR; its conformance checklist [`fragments/checklists/self-host-inference-engine-ollama.md`](../../fragments/checklists/self-host-inference-engine-ollama.md)
- [Ollama — Structured outputs (JSON-schema via OpenAI-compatible `response_format`)](https://docs.ollama.com/capabilities/structured-outputs) — `vendor-docs` — covers the Cmd+K strict-resolver requirement
- [Ollama — source (MIT)](https://github.com/ollama/ollama) — `community-repo` — engine license + CPU/GPU support
- [vLLM — documentation](https://docs.vllm.ai/en/latest/) — `vendor-docs` — the GPU-grade trip-wire engine
- [LiteLLM — documentation (gateway this engine plugs into)](https://docs.litellm.ai/) — `vendor-docs` — third-upstream integration point
- Related AgDRs: [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) (the model served), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) (gateway + scope flip), [AgDR-0148](AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md) (Unleash gate), [AgDR-0206](AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md) + [AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) (consumers)
