---
id: AgDR-0174
timestamp: 2026-05-16T15:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: proprietary
license_osi: false
cost_model: paid-only
cost_exception_reason: |
 Anthropic API + OpenRouter are paid managed LLM services with no free-self-host equivalent for the closed-weight frontier models the paved road consumes (per AgDR-0173 methodology output). Self-hosting OSS frontier models on OVH GPU is non-boring infra (OVH GPU L40S/H100 €889/mo + frontier OSS not single-node feasible + zero published B2B SaaS adopter at this tier). LiteLLM itself is Apache-2.0 OSS self-hosted (no SaaS cost), but the underlying providers it routes to are paid per-token. Per AgDR-0003 free-self-host preference, this clash is justified per Dan McKinley "three paragraphs of pain" framing because (a) closed-weight frontier models not self-hostable by definition, (b) all comparable B2B SaaS competitors at this tier consume managed LLM API paid per-token, (c) no EU residency requirement under the dev-tooling-only scope statement below.
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-16
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/litellm/config.yaml
    sha256: 12cfaf684616bf1237e26991a60fa4629b91f810d2c6608d9a9088f241f0df08
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-litellm-budget-baseline.ts
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'ghcr.io/berriai/litellm' }
---

# Anthropic API direct + OpenRouter with LiteLLM proxy as the LLM provider stack

> In the context of an AI-agent paved-road needing LLM providers for dev tooling only, where the previous Bedrock EU stack was driven by an EU residency constraint that no longer applies, I decided Anthropic API direct + OpenRouter (provider-pinned) behind LiteLLM, to achieve frontier model access without lock-in plus deterministic precision, accepting per-token managed-API pricing.

## Scope statement (load-bearing — re-evaluate if this changes)

**LLM inference in the OLS paved road v1 = dev tooling only:**

- opencode local + remote dev sessions per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)
- pr-agent CI review per [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)
- ad-hoc agent runs (research, audit, refactor) on dev laptops + the OVH dev/CI VPS

**Customer-facing inference is self-hosted (EU), not via these cloud upstreams.** Dev-tooling traffic (source code + AgDR context + project documentation) traverses the cloud API — this is not "personal data" per [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) GDPR scope and does not invoke the EU-residency requirement. **Customer-facing in-app AI** (text correction [AgDR-0206](AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md), Cmd+K [AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md)) is served by a **self-hosted EU upstream** (Mistral [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) + Ollama [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md)) added to the LiteLLM `model_list` — keeping customer text inside the EU perimeter; it does NOT use the Anthropic / OpenRouter cloud upstreams.

**Pivot executed**: customer-facing inference was introduced and — rather than a managed EU provider — resolved to a **self-hosted EU stack** (Mistral [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md) + Ollama [AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md)) on sovereignty + zero-marginal-cost grounds, added as a third upstream behind this same LiteLLM gateway. The dev-tooling cloud stack here is unchanged.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| AWS Bedrock EU + LiteLLM (v1, 2026-05-07) | EU residency + central spend; Bedrock onboarding gates models | Driven by EU constraint that no longer applies under v2 scope; +10% regional premium unjustified; Bedrock model lag (Opus 4.7 + MiniMax M2.5 took weeks to land); AWS dependency for a non-AWS shop |
| **Anthropic API direct + OpenRouter behind LiteLLM** | No regional premium on Anthropic; day-0 access to new models on both upstreams; single OpenAI-compatible endpoint via LiteLLM; per-dev budgets + spend tracking unchanged from v1.1; OpenRouter routes to first-party hosts (creator-of-the-model) for the OSS picks | OpenRouter adds ~5% Stripe credit-purchase fee on top-ups (no markup on tokens themselves per [OpenRouter FAQ verbatim](https://openrouter.ai/docs/faq)); 2 upstream accounts to manage instead of 1 |
| OpenRouter as sole upstream (Claude routed through OR too) | Single API key | Adds Stripe fee to Claude calls with no offsetting benefit (Anthropic = sole Claude host on OR — no markup-saving, no provider-diversification gain); Claude is the heaviest cost line, paying fee on it is unjustified |
| Anthropic + Mistral La Plateforme behind LiteLLM | French parent for Mistral (CLOUD-Act-isolated) | Mistral family loses on Tier A sources to the picked exec model from AgDR-0173 methodology; EU advantage moot under dev-tooling-only scope |
| Direct provider APIs without LiteLLM in front | Lowest overhead | Loses central spend tracking + virtual keys + Prometheus metrics + ntfy budget alerts (the entire AgDR-0164 budget extension). LiteLLM is provider-agnostic value-add infrastructure. |
| Self-host inference on EU infra (**partially adopted** for customer-facing flows per [AgDR-0218](AgDR-0218-self-host-inapp-model-mistral-eu-sovereign.md)/[AgDR-0219](AgDR-0219-self-host-inference-engine-ollama.md)) | EU sovereignty + zero per-token cost | Non-boring SRE burden; frontier OSS not single-node feasible — so kept OUT of the **dev-tooling** stack (frontier coding models). **Adopted** for **customer-facing** correction / Cmd+K (smaller Mistral model, Ollama CPU-now / vLLM-GPU-later) where sovereignty is binding |

## Decision

Adopt the following 3-layer LLM provider stack (paved road v2) **because** dev-tooling-only scope removes the EU-residency constraint that drove the previous Bedrock EU pick, opening access to Anthropic API direct (no regional premium, day-0 Claude model availability) and OpenRouter (single API key for the multi-provider OSS / Chinese-frontier picks chosen by the [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) methodology); and because the routing-abstraction layer ([LiteLLM Apache-2.0 OSS](https://github.com/BerriAI/litellm)) is decoupled from upstream choice — all the budget/attribution/Prometheus/ntfy infrastructure of the previous decision stays intact.

1. **Primary upstream: Anthropic API direct** (Claude family)

   - Endpoint: `https://api.anthropic.com` <!-- # agdr-skip-url-check -->
   - Auth: API key minted at [console.anthropic.com](https://console.anthropic.com), stored in [OVH Secret Manager](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) under `secret/llm/anthropic/api_key`.
   - Pricing: standard Anthropic per-token (no regional premium).
   - **Anthropic API ≠ Claude Pro/Max/Team/Enterprise subscriptions** per [Claude Code setup docs verbatim](https://code.claude.com/docs/en/setup): *"Claude Code requires a Pro, Max, Team, Enterprise, or Console account."* The Console (API) account is billed separately from claude.ai subscriptions. The paved road consumes Console; personal Max plans of individual devs are orthogonal — no quota sharing with the paved-road stack.
   - Why direct (not via OpenRouter): Anthropic is the sole Claude host on OpenRouter at no markup, but OpenRouter adds ~5% Stripe credit-purchase fee on top-ups. Direct is materially cheaper for the heaviest cost line and removes one indirection.

2. **Secondary upstream: OpenRouter** (everything else)

   - Endpoint: `https://openrouter.ai/api/v1` <!-- # agdr-skip-url-check -->
   - Auth: API key minted at [openrouter.ai/keys](https://openrouter.ai/keys), stored in OVH Secret Manager under `secret/llm/openrouter/api_key`.
   - Pricing: pass-through of provider price ([OpenRouter FAQ verbatim](https://openrouter.ai/docs/faq): *"We pass through the pricing of the underlying model providers without any markup, so you pay the same rate as you would directly with the provider."*); ~5% fee on Stripe credit top-ups (rendered dynamically on the credit-purchase UI; verify at top-up time).
   - **Provider-pinning policy** (NOT auto-route): every entry in the LiteLLM `model_list` that points at OpenRouter specifies an `extra_body.provider.order` with `allow_fallbacks: false` for B2B SaaS prod-grade determinism (no quantization surprise FP8 vs BF16, no rate-limit roulette). Preference order:
     - **First-party** (the model creator hosting their own weights) — authoritative precision
     - **Vetted third-party**: Together / Fireworks / Cerebras at BF16
     - **Last resort**: DeepInfra (verify quantization; FP4 disqualifier for prod-grade)
   - Specific picks + their pinned providers live in the [AgDR-0173 decision log](AgDR-0173-trusted-sources-for-llm-evaluation.md#decision-log), not in this AgDR. Adding/rotating a model = update both the decision log and `templates/deploy/litellm/config.yaml` in the same commit.

3. **Routing abstraction: LiteLLM (Apache-2.0 OSS) self-hosted Docker container** (unchanged from v1.1)

   - Single OpenAI-compatible endpoint for all consumers (`http://litellm:4000/v1` internal; `https://llm.example.com/v1` via Caddy if remote consumer needs it). <!-- # agdr-skip-url-check -->
   - Virtual key management + spend tracking + cost-per-tenant attribution (extension below — unchanged).
   - Audit log forwarding to [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md).
   - Caddy edge per [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) with internal-only ACL.

4. **Consumers wire the stack via the LiteLLM endpoint** (unchanged)

   - opencode ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) — bootstrapper writes `opencode.json` with the `litellm` provider pre-wired (consumer-side wiring detailed in the extension section below).
   - PR-Agent ([AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)) — points `OPENAI.API_BASE` at the LiteLLM endpoint.
   - Each dev gets a personal LiteLLM virtual key for budget + attribution.

5. **No customer-facing inference in v1** — see scope statement above. The previous "All in-app AI features → LiteLLM → Bedrock EU" line of v1.x is retired; no analogue exists in v2.

6. **Trip wires**

   - **Customer-facing inference (re-introduce EU constraint)** — if a later phase adds AI features processing customer data: re-apply [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) with EU-residency reinstated as project-context filter.
   - **Anthropic pricing divergence > 20%** — re-evaluate via [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) decision log; OpenRouter Anthropic routing is NOT an automatic escape (same upstream price + ~5% top-up fee).
   - **OpenRouter access disruption** — fallback wire-up: add the picked exec model to LiteLLM with a direct-provider entry (Together / Fireworks API direct) and flip the `model_list` entry. One config-block change.
   - **First-party provider throughput insufficient** (per model picked in 0173 decision log) — switch the `provider.order` to the next-preferred vetted host (Fireworks BF16 typically); document in the same 0173 decision-log row.

7. **Budget, attribution & alerting baseline** — extension below; unchanged from v1.1.

## Budget, attribution & alerting (extension)

> This section is **unchanged from v1.1**: it concerns LiteLLM's own budget/attribution/Prometheus/ntfy/Grafana wiring, which is provider-agnostic. The v2 upstream switch (Bedrock → Anthropic + OpenRouter) does not affect this layer. Fulfils the [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) line 93 forward-reference to "an AgDR-0174 extension at the LiteLLM gateway".

### Attribution dimensions pinned

| Dimension | Mechanism | LiteLLM source |
|---|---|---|
| Per-virtual-key | `/key/generate` per dev with `max_budget` + `budget_duration` | [virtual_keys](https://docs.litellm.ai/docs/proxy/virtual_keys) |
| Per-team | `/team/new` per logical team with `max_budget` + `budget_duration` | [team_budgets](https://docs.litellm.ai/docs/proxy/team_budgets) |
| Per-user | `LiteLLM_UserTable` populated via `/user/new`; `user_id` label on metrics | [users](https://docs.litellm.ai/docs/proxy/users) |
| Per-model | Native label on all spend/token Prometheus metrics | [prometheus](https://docs.litellm.ai/docs/proxy/prometheus) |
| Per-agent (e.g. opencode / pr-agent / research) | Static `x-litellm-tags` header from consumer → LiteLLM `tag_spend_logs` | [tag_routing](https://docs.litellm.ai/docs/proxy/tag_routing) (tracking is OSS; tag-based routing is enterprise — not needed) |
| Per-session | **Deferred** — `metadata.session_id` available in DB/logs; not a Prometheus label. Trip-wire to Langfuse if trace-UI becomes a hard requirement. | (gap, see trip wires) |

### Convention: one virtual key per dev

Each developer receives a personal LiteLLM virtual key with their own `max_budget` (e.g. €50/month default, raisable per request). When the user is solo, this is one key; when the team grows, key-per-dev scales linearly and gives clean revocation. Tag-based attribution via `x-litellm-tags` is layered on top to slice by agent (`opencode` / `pr-agent` / research) without multiplying keys.

### LiteLLM config additions to `deploy/litellm/config.yaml`

```yaml
litellm_settings:
  callbacks: ["prometheus"]
  set_verbose: false
  drop_params: true

general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY
  database_url: os.environ/DATABASE_URL
  alerting: ["webhook"]
  alert_types:
  - budget_alerts
  - spend_reports
  - llm_exceptions
  - daily_reports
  alert_to_webhook_url:
    budget_alerts: os.environ/NTFY_BUDGET_WEBHOOK_URL
    spend_reports: os.environ/NTFY_BUDGET_WEBHOOK_URL
    llm_exceptions: os.environ/NTFY_BUDGET_WEBHOOK_URL
    daily_reports: os.environ/NTFY_BUDGET_WEBHOOK_URL
  spend_report_frequency: "1d"
```

`NTFY_BUDGET_WEBHOOK_URL` resolves to the same self-hosted ntfy server as [AgDR-0170](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md) with a distinct topic (e.g. `https://ntfy.example.com/budget-alerts`). LiteLLM's webhook payload format documented at [alerting docs](https://docs.litellm.ai/docs/proxy/alerting); ntfy accepts arbitrary POST bodies. <!-- # agdr-skip-url-check -->

### Prometheus scrape

LiteLLM exposes `/metrics` at the proxy port. The Prometheus scrape config (per [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)) adds a target:

```yaml
scrape_configs:
  - job_name: litellm
    static_configs:
      - targets: ['litellm:4000']
    metrics_path: /metrics
```

Verified metric names (verbatim from [LiteLLM Prometheus doc](https://docs.litellm.ai/docs/proxy/prometheus)):

- `litellm_spend_metric` (labels: `end_user`, `hashed_api_key`, `api_key_alias`, `model`, `team`, `team_alias`, `user`)
- `litellm_total_tokens_metric`, `litellm_input_tokens_metric`, `litellm_output_tokens_metric`
- `litellm_requests_metric`, `litellm_proxy_total_requests_metric`
- `litellm_remaining_team_budget_metric`, `litellm_remaining_api_key_budget_metric`
- `litellm_team_max_budget_metric`, `litellm_api_key_max_budget_metric`

### Grafana dashboards + alerts (per AgDR-0124)

Per [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md), dashboards live in `deploy/grafana/dashboards/` and consume the above Prometheus metrics. Recommended panels:

- Spend per `api_key_alias` (line chart, last 30d)
- Spend per `model` (stacked bar, last 30d)
- Remaining budget per team + per key (gauge, real-time)
- Token volume per agent (filter by `x-litellm-tags` extracted from metadata, last 7d)

Recommended alert rules (Grafana Alerting → ntfy contact point per AgDR-0124 line 64):

- `litellm_remaining_team_budget_metric < 0.2 * litellm_team_max_budget_metric` — 80% budget consumed
- `rate(litellm_requests_metric[5m]) > <threshold>` — request rate anomaly
- `litellm_remaining_api_key_budget_metric < 5` — €5 left on a key (hard stop imminent)

### Consumer-side per-dev attribution (opencode)

Consumer-project `opencode.json` wires a LiteLLM provider with a static `headers.x-litellm-tags` block for per-dev + per-agent attribution. The block is written by `spr init` at scaffolding time (NOT in `templates/opencode.json` — values are project-specific per [AgDR-0164](AgDR-0164-ai-agent-budget-guardrails.md) line 93 + [AgDR-0069](AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md)). The `npm: @ai-sdk/openai-compatible` field tells opencode which Vercel AI SDK package to load; the `models` map mirrors the LiteLLM `model_list` aliases — adding/rotating a model = both sides updated together.

Canonical shape (models populated from [AgDR-0173 decision log](AgDR-0173-trusted-sources-for-llm-evaluation.md#decision-log) at scaffold time):

```json
{
  "provider": {
    "litellm": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "LiteLLM proxy",
      "options": {
        "baseURL": "{env:LITELLM_BASE_URL}",
        "apiKey": "{env:LITELLM_VIRTUAL_KEY}",
        "headers": {
          "x-litellm-tags": "dev-${USER},opencode"
        },
        "timeout": 300000
      },
      "models": {
        "<capability-model-alias>": { "name": "...", "limit": { "context": 0, "output": 0 } },
        "<exec-model-alias>":       { "name": "...", "limit": { "context": 0, "output": 0 } }
      }
    }
  }
}
```

The `x-litellm-tags` header populates LiteLLM's `tag_spend_logs` for slice-by-agent queries. `${USER}` expands at runtime (Linux/macOS; Windows devs export `USER` explicitly). `{env:LITELLM_BASE_URL}` and `{env:LITELLM_VIRTUAL_KEY}` are resolved by opencode from the dev's shell / `.env`; typical local-dev values are `http://localhost:4000/v1` for the compose-published port + a personal virtual key minted via LiteLLM `/key/generate`.

### Recipes `llm-stats` + `llm-budget` + `llm-dashboard`

Daily-use entry points (mechanical, [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9):

- `just llm-stats` — prints spend last 30 days per `api_key_alias` × `model` (queries LiteLLM `/spend/logs`).
- `just llm-budget` — prints `{ alias, spend, max_budget, remaining }` JSON for the current virtual key (queries LiteLLM `/key/info`).
- `just llm-dashboard` — opens the LiteLLM spend Grafana dashboard (`$GRAFANA_URL/d/litellm-spend`) in the default browser.

All three fail loud if `LITELLM_BASE_URL` / `LITELLM_VIRTUAL_KEY` / `LITELLM_MASTER_KEY` envs are missing rather than invent numbers.

### Tier-2 fitness function

[`scripts/fitness/run-litellm-budget-baseline.ts`](../../scripts/fitness/run-litellm-budget-baseline.ts) asserts the LiteLLM config (when present at the documented path) contains the budget/alerting/Prometheus blocks. Fail-loud on drift.

### Trip wires (extension-specific)

- **Adopt Langfuse** ([MIT, ThoughtWorks Radar Vol 34 Trial](https://www.thoughtworks.com/radar/platforms/langfuse), [self-host docs](https://langfuse.com/self-hosting)) if per-session trace UI becomes a hard requirement.
- **Adopt OpenMeter** if billing-export-per-tenant (charging end customers) becomes a need — orthogonal to dev attribution.
- **Adopt tag-based routing** (LiteLLM enterprise feature) if compliance requires routing certain tags to specific regions.
- **Revisit "one key per dev"** if the team exceeds ~30 devs.

### Token budget (extension)

McKinley innovation tokens spent for this extension: **0**. Every pin is a verbatim LiteLLM schema value or composition with existing pinned tools.

## Consequences

### Docker Compose extension (`deploy/compose/docker-compose.llm.yml`)

```yaml
services:
  litellm:
    image: ghcr.io/berriai/litellm:main-latest
    restart: unless-stopped
    environment:
      DATABASE_URL: postgres://litellm:${LITELLM_DB_PASSWORD}@postgres:5432/litellm
      LITELLM_MASTER_KEY: ${LITELLM_MASTER_KEY}
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY}
      OPENROUTER_API_KEY: ${OPENROUTER_API_KEY}
    volumes:
      - ./deploy/litellm/config.yaml:/app/config.yaml:ro
    command: --config /app/config.yaml --port 4000
    networks: [app_net]
    depends_on: [postgres]
```

(Bedrock OIDC federation IAM role of v1 is no longer needed; `templates/deploy/tofu/litellm-bedrock-role.tf` is deleted in the same commit.)

### LiteLLM config shape (`templates/deploy/litellm/config.yaml`)

The template carries the **current** picks from the [AgDR-0173 decision log](AgDR-0173-trusted-sources-for-llm-evaluation.md#decision-log). Schematic shape (not a literal copy — see the template file for the live values):

```yaml
model_list:
  # Best capability — Anthropic API direct (no OpenRouter indirection)
  - model_name: <capability-model-alias>     # per AgDR-0173 decision log
    litellm_params:
      model: anthropic/<model-id>
      api_key: os.environ/ANTHROPIC_API_KEY

  # Best price/quality — OpenRouter, provider-pinned to first-party (creator-of-the-model)
  - model_name: <exec-model-alias>           # per AgDR-0173 decision log
    litellm_params:
      model: openrouter/<vendor>/<model-id>
      api_key: os.environ/OPENROUTER_API_KEY
      extra_body:
        provider:
          order: ["<first-party-or-vetted-provider>"]  # per AgDR-0173 decision log
          allow_fallbacks: false

general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY
  database_url: os.environ/DATABASE_URL
```

### Caddy snippet (`deploy/caddy/Caddyfile`)

```caddy
llm.example.com {
  @internal {
    remote_ip 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16
  }
  handle @internal {
    reverse_proxy litellm:4000
  }
  respond 403
}
```

### NestJS consumer pattern (unchanged — provider-agnostic)

```typescript
// templates/backend/apps/api/src/llm/llm.service.ts — calls LiteLLM, NOT upstream provider SDKs directly
@Injectable()
export class LlmService {
  private readonly client = new OpenAI({
    baseURL: 'http://litellm:4000/v1', // <!-- # agdr-skip-url-check -->
    apiKey: process.env.LITELLM_VIRTUAL_KEY,
  });

  async invoke(modelName: string, prompt: string): Promise<string> {
    const res = await this.client.chat.completions.create({
      model: modelName, // alias per AgDR-0173 decision log
      messages: [{ role: 'user', content: prompt }],
    });
    return res.choices[0].message.content ?? '';
  }
}
```

### GDPR / compliance

- **Scope = dev tooling only**: source code + AgDR context + project documentation transit the API. No customer PII processed. The EU-residency provisions of [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) do not bind this LLM stack in v1 (per scope statement above).
- **Training opt-out**: Anthropic API contractually never trains on customer prompts/completions per [Anthropic Commercial Terms](https://www.anthropic.com/legal/commercial-terms). OpenRouter passes through the underlying provider's training stance; for any picked first-party provider, verify the training opt-out clause at pin time and record the cite in the [AgDR-0173 decision log row](AgDR-0173-trusted-sources-for-llm-evaluation.md#decision-log).
- **DPA**: Anthropic Commercial DPA auto-attached on Console account. OpenRouter DPA available on the OpenRouter Enterprise tier (not adopted v1 — verify need at scale-out).
- **Audit**: LiteLLM logs forwarded to [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) audit pipeline.
- **Trip wire on scope change**: re-introducing customer-facing inference reactivates the full [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) data-lifecycle umbrella (EU residency, sub-processor whitelist, DPA review).

### Token budget

McKinley innovation tokens spent: **1** (paid-only clash AgDR-0003). Justified per "three paragraphs of pain": closed-weight frontier models not self-hostable; all B2B SaaS competitors at this tier consume managed LLM API; no EU residency constraint under dev-tooling-only scope.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-16
**Alignment:** N/A

**Justification:** Stack-composition AgDR that combines three independent vendor services (Anthropic API, OpenRouter, LiteLLM) into a paved-road provider chain. There is no upstream "canonical Anthropic + OpenRouter + LiteLLM" specification to align against — the composition is our synthesis driven by the [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) methodology output + the dev-tooling-only scope statement above. Each vendor's own documentation is cited inline (Anthropic API, OpenRouter docs + FAQ + provider-routing, LiteLLM proxy docs) in the body sections rather than as a single Baseline to deviate from.

**Per-vendor positions vs paved-road choices** (deviations from default-out-of-the-box vendor usage):

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Provider routing | LiteLLM docs equally support direct SDK and proxy modes | Self-hosted proxy container behind Caddy with virtual key management exclusively | Single OpenAI-compatible endpoint for every consumer (opencode, CI, app); central spend tracking + audit ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)); future provider switch = config-only change |
| OpenRouter provider selection | OpenRouter [auto-routes by default](https://openrouter.ai/docs/provider-routing) ("the best providers that are able to handle your prompt size and parameters") | Explicit per-model provider pinning via `extra_body.provider.order` + `allow_fallbacks: false` | Determinism: no quantization surprises (FP8 vs BF16), no rate-limit roulette; B2B SaaS prod-grade rigor per [user_team_context](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/user_team_context.md). Auto-route acceptable for personal/advisory use; not paved road |
| Anthropic via OpenRouter | OpenRouter exposes Anthropic models too | Direct Anthropic API for Claude (not via OpenRouter) | OpenRouter adds ~5% Stripe credit-purchase fee with no markup-saving on Claude (Anthropic = sole Claude host). Direct API is materially cheaper for the heaviest cost line |
| Auth | Anthropic + OpenRouter both support API keys | Long-lived API keys stored in OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) | No OIDC federation available for Anthropic API; OVH Secret Manager secret rotation policy applies |

## Artifacts

- LiteLLM config: `templates/deploy/litellm/config.yaml`
- Compose extension: `templates/deploy/compose/docker-compose.llm.yml`
- Caddy snippet: `templates/deploy/caddy/Caddyfile`
- NestJS module: `templates/backend/apps/api/src/llm/`
- Bedrock IAM role (`templates/deploy/tofu/litellm-bedrock-role.tf`): **deleted** with this rewrite (no Bedrock upstream)
- Runbook: [`fragments/runbooks/anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md`](../../fragments/runbooks/anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) — full operational lifecycle (provisioning, deploy, dev onboarding, daily use, rotation, re-evaluation triggers)
- Just recipes: `llm-bootstrap-env`, `llm-stack-up`, `llm-stack-down`, `llm-mint-key`, `llm-revoke-key`, `llm-stats`, `llm-budget`, `llm-dashboard` (`templates/monorepo-base/justfile`)

External sources:

- [Anthropic API documentation](https://docs.claude.com/en/api/getting-started)
- [Anthropic Commercial Terms](https://www.anthropic.com/legal/commercial-terms)
- [Claude Code setup — Console account section](https://code.claude.com/docs/en/setup) (Pro/Max ≠ API billing)
- [OpenRouter documentation](https://openrouter.ai/docs)
- [OpenRouter FAQ — pricing pass-through](https://openrouter.ai/docs/faq)
- [OpenRouter provider routing docs](https://openrouter.ai/docs/provider-routing)
- [LiteLLM — GitHub (Apache-2.0)](https://github.com/BerriAI/litellm)
- [LiteLLM — Documentation](https://docs.litellm.ai/)
- [ThoughtWorks Technology Radar Vol 34 — LiteLLM](https://www.thoughtworks.com/en-gb/radar/languages-and-frameworks/litellm)
