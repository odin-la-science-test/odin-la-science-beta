---
id: AgDR-0218
timestamp: 2026-06-02T12:00:00Z
agent: claude-code
model: claude-opus-4-8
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
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/self-host-inapp-model-mistral-eu-sovereign.md
---

# Self-hosted open-weight model for customer-facing in-app AI — Mistral (NeMo 12B / Mistral Small) over Gemma 4 and Qwen 3, on European-sovereignty grounds

> In the context of OLS self-hosting customer-facing AI under an EU-sovereignty, zero-cost mandate, facing which open-weight family to run, I decided Mistral (mistral-nemo 12B now, Mistral Small later) over Gemma 4 and Qwen 3, to keep European provenance and French quality, accepting a lower ceiling than frontier cloud.

## Context

- OLS is pivoting its customer-facing AI features — text correction ([AgDR-0206](AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md)) and the Cmd+K `ask` resolver ([AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md)) — from cloud LLM / rule-based LanguageTool to **self-hosted inference** on the OVH (France) VPS. The driver is **European data + model sovereignty** and **elimination of per-token cost**.
- This is a **different selection problem** from [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md), which picks frontier coding/agentic models for **dev tooling** via Tier-A contamination-resistant leaderboards. The customer-facing self-host axis optimizes a different barème: **open weights + OSI license**, **European provenance**, **French-language quality**, **fits-on-hardware** (CPU now, single GPU later), and **reliable structured / tool output** for the Cmd+K resolver — not SWE-bench coding scores.
- Candidate open-weight families (all Apache-2.0): **Mistral** (France), **Gemma 4** (Google / US), **Qwen 3** (Alibaba / China).
- The **engine / serving stack** is a separate decision — [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md), the self-host twin of [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md). This AgDR decides *which model*; 0219 decides *how it is served*.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Mistral: Ministral 3 (3B/8B/14B) now + Mistral Small later, Apache-2.0 (chosen)** | French lab + Apache-2.0 → **full EU model + data sovereignty**; French is native; edge sizes (3B/8B) run on the **CPU VPS today**, Mistral Small (~24B) on the future GPU; supports structured output + tool calling for the Cmd+K resolver | Lower raw-benchmark ceiling than US/CN frontier; smaller ecosystem than Gemma/Qwen |
| B — Gemma 4 (E4B / 26B MoE / 31B, Google) | Strong raw scores (31B ranks #3 open on Arena); 140 languages; Apache-2.0; edge E4B | Google / **US IP** — only *partial* sovereignty (data stays EU on self-host, but model provenance is non-EU); off-message for an EU-sovereign positioning |
| C — Qwen 3 (Alibaba) | Top multilingual quality; Apache-2.0 | **Chinese provenance** — weakest sovereignty story; procurement / political risk for EU public-sector and research-lab buyers |
| D — Stay on cloud (status quo: 0174 + 0206 + 0217) | Best quality; zero local infra | Per-token cost; **data egress to US providers** — the exact posture the sovereignty mandate rejects |

## Decision

Chosen: **Option A — Mistral (Ministral 3 now, Mistral Small later)**, because the customer-facing mandate is **European sovereignty + zero marginal cost + French quality**, and Mistral is the only candidate that is simultaneously a **European lab**, **OSI / Apache-licensed**, **French-native**, and available in **CPU-viable edge sizes** (Ministral 3B/8B) with a **GPU-grade upgrade path** (Mistral Small) — making it the on-message pick where Gemma (US) and Qwen (CN) trade away the provenance that is the entire point. The raw-capability gap versus frontier cloud is accepted and bounded: correction and Cmd+K resolution are narrow tasks, and the deterministic Cmd+K path re-checks every resolved action ([AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) policy points 3–4).

### Specific picks (deployment reality)

- **The named pick was Ministral 3, but it is absent from Ollama's library** (the AgDR-0219 engine), so deployment used available Mistral models on the same family/sovereignty grounds.
- **First deployed `mistral` 7B** — corrects French well but, as a 7B, is **too small for strict instruction-following**: it over-generated on tricky inputs (hallucinated a table when one was mentioned in the text).
- **CPU-now (chosen): `mistral-nemo` 12B** — Apache-2.0, Mistral AI **with NVIDIA**, 128k context, French-strong; follows the correct-only instruction **reliably** on the CPU VPS (~14–28s), verified end-to-end. Served via [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md).
- **GPU-later (dedicated node):** **Mistral Small** (~24B) — the quality step when a GPU lands.
- **Provenance nuance:** NeMo is a Mistral release (French lab, Apache-2.0) built **in collaboration with NVIDIA** (US). Data sovereignty (self-hosted, zero egress) is unchanged; pure-Mistral provenance is slightly diluted vs the 7B — acceptable, revisit if a pure-EU 12B+ lands in Ollama.
- **Rotation:** re-evaluated event-driven (new EU SOTA open-weight, license change, French-quality regression, scope change) — recorded on this customer-facing/self-host axis, distinct from the [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) dev-tooling decision log.

## Consequences

- **0206 (correction) and 0217 (Cmd+K)** route their LLM tier to this model via the [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md) engine, behind the existing Unleash gate.
- **Sovereignty:** model weights + inference both on EU (OVH France) infrastructure — no US/CN dependency in the customer-facing path; resolves the sovereignty tension named in 0217 and 0206.
- **Cost:** zero marginal per-token cost; fixed infra cost only.
- **Quality trip-wire:** if French correction / resolution quality is insufficient on **mistral-nemo (12B)**, escalate to **Mistral Small (~24B, GPU node)** **before** considering any non-EU model — the sovereignty constraint outranks the raw-quality gap.
- **Methodology note:** [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md)'s Tier-A frontier-coding leaderboards (Vals, SWE-rebench, AA) **do not cover** small multilingual correction models; selection here is driven by the criteria above plus an **advisory internal French hold-out eval** (correction + Cmd+K resolution on real OLS text), not by SWE-bench. This gap is intentional, not an omission.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-02
**Alignment:** N/A

**Justification:** Model-selection AgDR on the customer-facing self-host axis. There is no upstream canonical "which open-weight model for an EU-sovereign SaaS correction / resolution feature" specification to align against — the choice synthesizes project-context constraints (European provenance, OSI/Apache license, French quality, CPU/GPU fit, structured output) against the published open-weight families. Each family's own documentation is cited in Artifacts; the methodology kinship is with [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md), but its frontier-coding Tier-A sources are deliberately out of scope here (see Methodology note).

## Artifacts

- This AgDR; its conformance checklist [`fragments/checklists/self-host-inapp-model-mistral-eu-sovereign.md`](../../fragments/checklists/self-host-inapp-model-mistral-eu-sovereign.md)
- [Mistral — Introducing Mistral 3 (Ministral 3 = 3B/8B/14B, Apache-2.0, 40+ languages)](https://mistral.ai/news/mistral-3/) — `vendor-blog` — named family sizes + license + multilingual claim
- [Mistral — Mistral NeMo (12B, Apache-2.0, Mistral AI + NVIDIA, 128k ctx, FR-strong)](https://mistral.ai/news/mistral-nemo) — `vendor-blog` — the actually-deployed CPU model (per Specific picks)
- [Mistral — Open-model license FAQ (Apache-2.0)](https://help.mistral.ai/en/articles/347393-under-which-license-are-mistral-s-open-models-available) — `vendor-docs` — OSI license confirmation
- [Mistral — Models lineup (cloud to edge)](https://mistral.ai/models/) — `vendor-docs` — edge vs GPU size mapping (Ministral / Mistral Small)
- [Google — Gemma 4 model overview](https://ai.google.dev/gemma/docs/core) — `vendor-docs` — rejected Option B sizes (US provenance)
- [The Register — Mistral 3 rolls out full suite of Apache-licensed models](https://www.theregister.com/2025/12/02/mistral_3/) — `independent-press` — European-sovereignty + Apache-suite corroboration
- Related AgDRs: [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) (dev-tooling model methodology — sibling axis), [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md) (the serving engine), [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) (cloud LLM stack — scope updated), [AgDR-0206](AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md) (correction consumer), [AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md) (Cmd+K consumer)
