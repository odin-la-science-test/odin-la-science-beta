---
id: AgDR-0173
timestamp: 2026-05-16T14:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: false
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-16
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/trusted-sources-for-llm-evaluation.md
---

# Trusted sources for LLM evaluation (capability + price/quality)

> In the context of a paved-road choosing LLM providers and models needing principled evaluation, where many LLM benchmarks are vendor-marketing-padded, I decided to codify a trusted-sources list as evaluation references for capability + price/quality, to achieve discipline against marketing claims, accepting benchmark drift over time.

## Context

- Phase I.F.6 multi-agent research (discovery + provenance audit + skeptic report) consolidated published evidence on LLM leaderboard freshness, methodology, COI, and failure modes as of May 2026.
- Original AgDR-0173 (2026-05-07) used 4 sources: SWE-Pro Scale, Aider Polyglot, SWE-Verified (fallback), Artificial Analysis. Three lag by months (frontier 2026 models — Opus 4.7, Kimi K2.6, GPT-5.5, GLM-5.1, MiniMax M2.5/M2.7, DeepSeek V4 Pro — were absent or stale); SWE-Verified retired by OpenAI Feb 2026.
- Industry-published evidence of benchmark gaming (Llama-4 Maverick LMArena bait-and-switch; Singh et al. *Leaderboard Illusion*; ArenaHard 112% relative gain from leaderboard access; only 4/24 benchmarks with replication scripts; Kimi K2 HLE 21-point self-report gap) makes single-source reliance indefensible.
- METR July 2025 productivity study (16 senior OSS devs, 246 real issues) — AI-assisted devs 19% slower in reality, 20% faster in self-perception (39-point gap) — confirms that *no* public benchmark predicts real-world coding productivity for the team's target developer profile (B2B SaaS prod-grade per [user_team_context](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/user_team_context.md)).
- Internal hold-out eval + real-world A/B remain best practice but exceed team capacity for v1; tracked as advisory.
- **2026-05-16 v2 rewrite**: the previous "frontier exception" (waiver of the ≥1 contam-resistant requirement when sources lagged <90-day release coverage) fired on every re-application (2026-05-07, 2026-05-13) for the cheaper-tier pick because Scale officiel SWE-Pro + LiveCodeBench + Terminal-Bench Hard via AA collectively lag weeks-to-months on Chinese-frontier candidates (DeepSeek V4, Kimi K2.6, GLM 5.1, MiniMax M2.5/M2.7) — the exception became the rule, defeating its rigor purpose. Restructured the methodology around **Tier A sources that combine independent runs + contamination defense + sub-monthly refresh on the same surface** ([Vals AI Index v1.1](https://www.vals.ai/home) with private test set, [SWE-rebench](https://swe-rebench.com/) with per-row date-flagged contamination, [AA Intelligence Index v4](https://artificialanalysis.ai/leaderboards/models) with internal re-runs on internal dataset copies). The "≥2 Tier A non-composite" rule replaces the gameable exception with a clean gate. Vendor self-reports stay Tier B (claim, not data) — the alternative of treating vendor SWE-Pro Public scores as fresh-signal substitute fails on contamination grounds (vendors can train on the public split; Scale's private split is the binding part and is inaccessible to vendors).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Keep original 4-source methodology (SWE-Pro + Aider + SWE-Verified + AA) | No change cost; status quo | 3/4 sources lag months; SWE-Verified retired Feb 2026; Aider Polyglot dormant since Nov 2025 |
| Re-tier with separate "contam-resistant primaries" + "frontier-exception" escape (v1, 2026-05-13) | Surfaces multiple independent sources; mandatory defenses against documented failure modes; advisory layer | Exception fires on every Chinese-frontier pick (became the rule); rigor path lands on stale models systematically |
| Collapse to single fresh source (Artificial Analysis composite) | One source, day-0 freshness, simple | AA's own docs warn against composite for category-specific decisions; reintroduces composite-final problem |
| Trust vendor SWE-Bench Pro Public self-reports to fill the lag | Frontier coverage day-0 | Vendors can train on the public split (contamination); private split is the binding signal and is inaccessible to vendors; Kimi K2 HLE 21-pp self-report gap is the documented failure mode |
| **Tier A/B/C structure with Tier A sources that combine independent runs + private/date-flagged contamination defense + sub-monthly refresh on the same surface** (Vals AI Index v1.1, SWE-rebench, AA Intelligence Index) — "≥2 Tier A non-composite" gate, no frontier exception | Eliminates lag-vs-rigor tradeoff (three properties hold on the same source); clean disqualification gate replaces gameable exception; surfaces a contamination-defense mechanism per source instead of bolting one on | 4–6 week newest-release lag accepted as price of rigor; Vals AI publishes no formal COI disclosure (neutral by self-positioning, not by audit) |
| Build own internal benchmark only (replace all external) | Zero external dependency; cannot be gamed | Requires capacity the team does not yet have; loses external industry signal; reinvents what published sources already produce |

## Decision

Adopt the Tier A/B/C source structure documented below, **because** the previous "≥3 indep + ≥1 contam-resistant + frontier-exception" structure (v1, 2026-05-13) triggered its exception on every re-application for the Chinese-frontier cheaper-tier candidates — the exception became the rule, defeating its rigor purpose; and because the three properties the previous structure tried to satisfy across separate sources (independent runs, contamination defense, sub-monthly refresh) hold **simultaneously on the same surface** in Tier A sources identified here ([Vals AI Index v1.1](https://www.vals.ai/home) private test set + weekly cadence; [SWE-rebench](https://swe-rebench.com/) per-row date-flagged contamination + continuous OSS mining; [AA Intelligence Index v4](https://artificialanalysis.ai/leaderboards/models) internal re-runs on internal dataset copies + live updates). The "≥2 Tier A non-composite" rule replaces the gameable exception with a clean disqualification gate.

### Tier A — primary (≥2 non-composite cover the candidate, mandatory for every pick application)

1. **[Vals AI Index v1.1 + sub-benchmarks](https://www.vals.ai/home)** — neutral third-party platform self-identifying as "unbiased evaluation"; [methodology page](https://www.vals.ai/methodology) verbatim: *"Test Set: This dataset remains private at all times, and is the only dataset that is used for the benchmarks we publish."* Multi-run mean for variance-prone benches (AIME, CaseLaw). Index v1.1 dated 2026-05-13. Covers Western + Chinese-frontier on the same surface. Sub-benchmarks usable independently as Tier A non-composite signals:
 - [Vals Terminal-Bench 2.0](https://www.vals.ai/benchmarks/terminal-bench-2) — agentic coding pass@1
 - [Vals Vibe Code Bench v1.1](https://www.vals.ai/benchmarks/vibe-code) — end-to-end web-app tasks (Supabase, Stripe test-mode, browsing)
 - [Vals SWE-Bench Verified re-run](https://www.vals.ai/benchmarks/swebench) — Tier B cross-check only (original SWE-Verified retired Feb 2026)

 **Caveat to pin in any application**: Vals AI does not publish a formal COI / independence disclosure on its methodology page. Treat as "neutral by self-positioning, not by audit."

2. **[SWE-rebench (Nebius)](https://swe-rebench.com/)** — explicit **per-row contamination flag**: for each (model, task) pair, the system compares OSS issue creation date vs model release date; rows where the issue predates the model are flagged red and **excluded from "clean" ranking**. Continuously mined from active OSS repos, fixed ReAct scaffold, 128K context. Methodology: [swe-rebench.com/about](https://swe-rebench.com/about). **Strict rule**: a model flagged red is disqualified from Tier A coverage on this source, irrespective of headline score. Operator = Nebius (cloud provider; mild commercial COI). Coverage focused on Western + open-weight Chinese-frontier.

3. **[Artificial Analysis Intelligence Index v4](https://artificialanalysis.ai/leaderboards/models)** — composite of 10 evals (GDPval-AA, τ²-Bench Telecom, [Terminal-Bench Hard](https://artificialanalysis.ai/evaluations/terminalbench-hard), SciCode, AA-LCR, AA-Omniscience, IFBench, HLE, GPQA Diamond, CritPt) re-run internally by AA on their own dataset copies; live updates with 72h perf window. Methodology: [artificialanalysis.ai/methodology/intelligence-benchmarking](https://artificialanalysis.ai/methodology/intelligence-benchmarking). **Composite-rejection applies for the binding pick rationale** — use the Intelligence Index as candidate-set filter but cite a specific sub-benchmark (Terminal-Bench Hard / SciCode / IFBench) as per-pick evidence. AA publishes no formal COI disclosure (commercial entity).

4. **[SWE-Bench Pro Public — Scale officiel](https://labs.scale.com/leaderboard/swe_bench_pro_public)** — GPL/proprietary codebase + private split (the binding signal), 1865 multi-language tasks; resolve-rate metric. **Expect weeks-to-months lag** before frontier models appear. Confirmatory anchor when the candidate is listed; do not gate on it (absence on Scale is not a disqualifier as long as ≥2 other Tier A non-composite sources cover the candidate). Scale Labs has structural COI with ranked labs (paying customers); mitigated by the private-split mechanism. **Vendor self-submissions on the public split are not data** (defense #4).

5. **[METR Time Horizons 1.1](https://metr.org/time-horizons/)** — 228-task private suite with canary-string anti-train marker; logistic curve fit for 50%/80% time-horizon; published ~7-month doubling trend. Independent 501(c)(3) (Model Evaluation and Threat Research). [Latest update 2026-05-08 per blog](https://metr.org/blog/2026-1-29-time-horizon-1-1/). Coverage skews toward Western frontier; Chinese-frontier models typically lag-covered (months). Use for capability-ceiling / long-horizon agentic anchoring.

### Tier B — cross-check (optional triangulation; never sole evidence)

- **[LiveBench](https://livebench.ai/)** — monthly ~1/6 dataset rotation; objective ground-truth scoring; LiveBench/NYU.
- **[LiveCodeBench via AA mirror](https://artificialanalysis.ai/evaluations/livecodebench)** — coding pass@1; problems May 2023 – May 2024 (saturating for 2026 frontier); coding-only. Native page at [livecodebench.github.io](https://livecodebench.github.io/leaderboard.html) is JS-rendered; use AA mirror.
- **[OpenRouter Rankings](https://openrouter.ai/rankings)** — real-time token-volume / market-share signal; **adoption tiebreaker only**, never as capability proof.
- **[BFCL V4 (Berkeley)](https://gorilla.cs.berkeley.edu/leaderboard.html)** — tool-use / function-calling specifically.
- **[ARC-AGI / ARC-AGI-2/3](https://arcprize.org/leaderboard)** — reasoning ceiling / fluid intelligence; not coding-aligned.
- **[BigCodeBench](https://huggingface.co/spaces/bigcode/bigcode-models-leaderboard)** — public dataset (contamination risk); triangulation only.
- **Vendor self-reports** (Anthropic / OpenAI / Z.AI / Moonshot / DeepSeek / Alibaba release blogs) — treated as **claim, not data** per defense #4.

### Tier C — AVOID (explicit)

- **[LMArena / Chatbot Arena](https://lmarena.ai/)** — [Leaderboard Illusion paper (Singh et al. 2025)](https://arxiv.org/abs/2504.20879) documented Meta-style private-variant gaming + commercial COI + length/format bias; [Llama-4 Maverick LMArena #2 vs public #32](https://techcrunch.com/2025/04/11/metas-vanilla-maverick-ai-model-ranks-below-rivals-on-a-popular-chat-benchmark/). Acceptable only as style-normalised preference signal; **never as capability ranking**.
- **[Vellum AI Leaderboard](https://www.vellum.ai/llm-leaderboard)** — marketing aggregator; vendor self-reports without contamination annotation.
- **[SWE-bench Verified standalone](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)** — officially retired by OpenAI Feb 2026 (contamination + 12-point scaffolding swings). Vals AI's independent re-run usable as Tier B cross-check.
- **HumanEval, MMLU, HellaSwag, GSM8K, MMLU-Pro (>90%), GPQA Diamond (>94%)** — saturated + contamination-known; do not cite for frontier model selection.
- **[llm-stats composite](https://llm-stats.com/methodology/llm-stats-score)** — 2-person YC aggregator (2025); aggregates already-contaminated benches. Individual data points OK as Tier B cross-check; composite never.
- **[Aider Polyglot](https://aider.chat/docs/leaderboards/)** — last update November 2025; effectively dormant for May 2026 picks.
- **Vendor self-reports as primary data** — see defense #4.
- **Any composite index as decision-final** — composite obscures category-specific signal; AA's own docs warn against this for use-case-specific decisions.

### Mandatory defenses (on every application)

1. **≥2 Tier A sources cover the candidate, both non-composite** (Vals Index v1.1 + at least one of: Vals sub-bench / SWE-rebench clean / AA sub-benchmark category-specific / Scale officiel / METR). **No frontier exception**: when fewer than 2 Tier A non-composite sources list the model, the model is not eligible. The 4–6 week newest-release lag (until weekly-cadence sources catch up) is accepted as the cost of rigor.

2. **SWE-rebench red-flag disqualifier**: if a model is flagged red on SWE-rebench, it is excluded from that source's Tier A coverage, regardless of headline score. Other Tier A sources may still cover it.

3. **Cutoff-aware filtering**: verify benchmark problem-release-dates vs candidate model training cutoff; discard pre-cutoff results. (LiveCodeBench DeepSeek demo: pre-cutoff 60% → post-cutoff 0%.)

4. **Distinguish self-reported vs independently-run**: vendor-released scores are **claims**, not data. Only count as Tier B cross-check. Evidenced failure modes: [Kimi K2 HLE 21-point self-report gap](https://arxiv.org/html/2506.12286v3), Llama-4 Maverick LMArena bait-and-switch, SWE-Verified 12-point scaffolding swings driving its retirement.

5. **Reject composite-final**: AA Intelligence Index acceptable as candidate-set filter; never as binding pick justification. Cite a per-category sub-benchmark.

6. **Style-blind evaluation**: strip emojis, normalise length, evaluate substance.

### Advisory (recommended, non-mandatory until team capacity allows)

- **Internal hold-out eval**: 20–50 private project-realistic tasks (multi-file, multi-language TS/Python); run candidates; compare pass/fail + quality. Only contamination-proof ground truth on the team's actual workload.
- **Real-world A/B per METR**: shadow-run candidate models on a percentage of actual dev tasks; measure time-to-merge + revert rate (not self-reported speedup). Survives all documented failure modes.

### How to apply

1. **Filter candidates** to those with ≥2 Tier A non-composite sources covering them. No frontier exception.
2. Among eligible candidates, pull per-source scores; weight per workload mix (agentic coding + tool-use + IFBench).
3. Apply defenses 2–6 mechanically.
4. Optionally consult Tier B for triangulation.
5. Apply **project-context constraints** from other AgDRs (license per [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md); customer-data-vs-dev-tooling scope per [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md); vendor-diversification preference per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)).
6. Pick: one **best capability** model (plan layer) and one **best price/quality** model (exec layer).
7. Update the decision log section below in-place with date + sources consulted (URLs) + flag for each (indep vs claim) + chosen models + provider.
8. Avoid Tier C explicitly.
9. If capacity allows, run advisory internal hold-out + real-world A/B before promoting picks to [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) / consumer-project `opencode.json`.

## Consequences

### Decision log

Re-applied event-driven (new SOTA on any primary anchor source, pricing change >20%, region availability change, contamination evidence on a current source, new benchmark scandal). Updated in-place — git history is the rotation log.

| Date | Tier | Pick | Provider | Sources consulted (flag: indep / claim) | Notes |
|------|------|------|----------|------------------------------------------|-------|
| 2026-05-16 | Best capability (plan) | **Claude Opus 4.7** | Anthropic API direct (sole Claude host) | Vals AI Index v1.1 #2 score 66.10 (indep, 2026-05-13); [Vals Terminal-Bench 2.0](https://www.vals.ai/benchmarks/terminal-bench-2) Opus 4.7 = 68.5 (indep); [Vals Vibe Code Bench v1.1](https://www.vals.ai/benchmarks/vibe-code) Opus 4.7 = #1 71.0 (indep); [AA Intelligence Index v4](https://artificialanalysis.ai/leaderboards/models) Opus 4.7 listed (indep composite — filter only); SWE-rebench Opus 4.6 = 65.3% clean #1 (indep predecessor evidence, 4.7 not yet listed); Anthropic release blog (claim, not data) | Defenses ✓ : 3 Tier A non-composite cover Opus 4.7 (Vals Index + Vals TB-2.0 + Vals Vibe Code) ; SWE-rebench has Opus 4.6 clean — no red flag risk for predecessor ; defense #2 N/A ; defense #5 ✓ (sub-benchmarks cited). Provider = Anthropic API direct: Anthropic is sole Claude host on OpenRouter at no markup over Anthropic pricing per [OpenRouter pricing pass-through verbatim](https://openrouter.ai/docs/faq) but OpenRouter adds ~5% credit-purchase fee on Stripe top-ups — direct is cheaper for single-vendor routing. Per [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) new stack: Anthropic direct for Claude family, OpenRouter for everything else, both behind LiteLLM. |
| 2026-05-16 | Best price/quality (exec) | **GLM 5.1 (Z.AI / Zhipu)** | OpenRouter, provider-pinned to Z.AI first-party | Vals AI Index v1.1 #7 score 52.14 (indep, 2026-05-13); **[SWE-rebench](https://swe-rebench.com/) #6 clean 62.7%** (indep + per-row date-flagged, 2026-04-19 leaderboard update — 0 red flags on this row); [AA Intelligence Index v4](https://artificialanalysis.ai/models/glm-5-1) GLM 5.1 = 51 / #4 in open-weight class (indep composite — filter only); [OpenRouter](https://openrouter.ai/z-ai/glm-5.1) blended $0.98 in / $3.08 out at 203K context (price + adoption signal, Tier B); Z.AI release blog 2026-04-07 (claim, not data) | Defenses ✓ : 2 Tier A non-composite cover GLM 5.1 (Vals Index + SWE-rebench clean) ; defense #2 ✓ (SWE-rebench red-flag = clear at row #6) ; defense #5 ✓ (cited Vals Index + SWE-rebench clean, not AA composite as binding). Vendor diversification ✓ (≠ Anthropic plan-layer). Per [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) provider stack: OpenRouter routing with `provider: { order: ["Z.AI"], allow_fallbacks: false }` for deterministic precision (B2B SaaS prod-grade per [user_team_context](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/user_team_context.md)). Z.AI provider availability and quantization to be visually re-confirmed at pin time via the OpenRouter providers UI (SPA blocks deterministic WebFetch). Trip-wire: switch to Fireworks (BF16 expected on listed weights) if Z.AI first-party throughput insufficient. |
| 2026-06-02 | Customer-facing self-host (EU) | **mistral-nemo 12B** (Mistral AI + NVIDIA, Apache-2.0; Mistral Small ~24B on GPU later) | Self-hosted Ollama on OVH-France behind LiteLLM ([AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) + [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md)) | Ministral 3 (named in 0218) is **absent from Ollama**; `mistral` 7B deployed first but **over-generated** (too small for strict instruction-following); escalated to **nemo 12B** — verified E2E (clean FR correction, no hallucination). Axis = EU sovereignty + Apache + FR + CPU-fit + structured output (NOT frontier-coding Tier-A); [Mistral NeMo](https://mistral.ai/news/mistral-nemo) (12B, Apache-2.0, FR-strong — vendor-blog) | **Methodology note:** the Tier-A frontier-coding leaderboards (Vals / SWE-rebench / AA) do not cover small multilingual correction models — governed by [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) on a distinct customer-facing / self-host axis. EU-residency satisfied by self-hosting. NeMo's NVIDIA-collab provenance slightly dilutes pure-Mistral sovereignty (data sovereignty unchanged). |

> Picks reflect methodology v2 applied 2026-05-16 (Tier A/B/C structure; no frontier-exception). Project-context constraints (dev-tooling picks): scope per [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md); customer-facing inference now exists on a **separate self-host axis** ([AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md)), EU-residency satisfied by self-hosting, not by this dev-tooling pick ; plan/exec hybrid per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) ; vendor diversification preferred. Re-apply on next event-driven trigger (new SOTA on any Tier A source, pricing change >20%, contamination evidence on a current source, new benchmark scandal, scope shift to customer-facing inference reintroducing EU constraint).

### Token budget

McKinley innovation tokens spent: **0** for the source list (cites existing published industry-standard leaderboards); **+1 conceptual boundary token** for the mandatory-defenses layer (6 enforceable rules on every application). Net cost ~1 token, justified by the documented failure modes the defenses prevent and by the v2 simplification (clean Tier A/B/C gate replaces the lag-bias-prone exception structure of v1).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-16
**Alignment:** N/A

**Justification:** Methodology AgDR that points to existing industry-standard leaderboards (Vals AI, SWE-rebench, Artificial Analysis Intelligence Index v4, SWE-Bench Pro Scale officiel, METR) plus encodes mechanical defenses against documented failure modes. There is no upstream "methodology for picking an LLM under contamination + gaming + lag pressure" specification to align against — the purpose of this AgDR is to synthesize the published evidence into a defensible methodology, deliberately rejecting single-source reliance, naive composite aggregation, vendor self-reports as data, and exception-based escape hatches that empirically degenerate into the rule. The AVOID list documents explicit deviation from sources the industry treats as legitimate but our research shows are demonstrably gameable or saturated.

## Artifacts

- This AgDR file (the methodology itself).
- [fragments/runbooks/trusted-sources-for-llm-evaluation.md](../../fragments/runbooks/trusted-sources-for-llm-evaluation.md) — runbook fragment for quarterly / event-driven re-application.
- Decision log = section above; updated in-place by editing this AgDR.

### External sources — Tier A primary (consulted on every application)

- [Vals AI Index v1.1](https://www.vals.ai/home) + [methodology](https://www.vals.ai/methodology)
- [Vals Terminal-Bench 2.0](https://www.vals.ai/benchmarks/terminal-bench-2)
- [Vals Vibe Code Bench v1.1](https://www.vals.ai/benchmarks/vibe-code)
- [SWE-rebench (Nebius)](https://swe-rebench.com/) + [about/methodology](https://swe-rebench.com/about)
- [Artificial Analysis Intelligence Index v4](https://artificialanalysis.ai/leaderboards/models) + [methodology](https://artificialanalysis.ai/methodology/intelligence-benchmarking)
- [Artificial Analysis Terminal-Bench Hard sub-benchmark](https://artificialanalysis.ai/evaluations/terminalbench-hard)
- [SWE-Bench Pro Public (Scale officiel)](https://labs.scale.com/leaderboard/swe_bench_pro_public)
- [METR Time Horizons 1.1](https://metr.org/time-horizons/) + [blog 2026-1-29](https://metr.org/blog/2026-1-29-time-horizon-1-1/)

### External sources — Tier B cross-check

- [LiveBench](https://livebench.ai/)
- [LiveCodeBench via AA mirror](https://artificialanalysis.ai/evaluations/livecodebench) (native [livecodebench.github.io](https://livecodebench.github.io/leaderboard.html) is JS-rendered)
- [OpenRouter Rankings](https://openrouter.ai/rankings)
- [BFCL V4 (Berkeley)](https://gorilla.cs.berkeley.edu/leaderboard.html)
- [ARC-AGI](https://arcprize.org/leaderboard)
- [BigCodeBench](https://huggingface.co/spaces/bigcode/bigcode-models-leaderboard)

### Failure-mode evidence consulted

- [The Leaderboard Illusion — Singh et al. arXiv:2504.20879](https://arxiv.org/abs/2504.20879)
- [Why we no longer evaluate SWE-bench Verified — OpenAI Feb 2026](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)
- [The SWE-Bench Illusion: When State-of-the-Art LLMs Remember Instead of Reason — arXiv:2506.12286](https://arxiv.org/html/2506.12286v3)
- [Meta's Llama-4 Maverick LMArena bait-and-switch — TechCrunch April 2025](https://techcrunch.com/2025/04/11/metas-vanilla-maverick-ai-model-ranks-below-rivals-on-a-popular-chat-benchmark/)
- [METR: Measuring the Impact of Early-2025 AI on Experienced OSS Developer Productivity](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)
- [How We Broke Top AI Agent Benchmarks — Berkeley RDI](https://rdi.berkeley.edu/blog/trustworthy-benchmarks-cont/)
- [Improving Your Model Ranking on Chatbot Arena by Vote Rigging — arXiv:2501.17858](https://arxiv.org/html/2501.17858v1)
- [LLM Stats methodology](https://llm-stats.com/methodology/llm-stats-score)
