---
id: AgDR-0130
timestamp: 2026-05-08T14:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/.lighthouserc.json
    sha256: 7861260a85793546b79d01d4944d65d6f242f3f30b5fb05c98724c58cdd727f8
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-sre-slo-performance-budgets-google-sre-workbook-core-web-vitals.sh
---

# SRE — SLO + Performance budgets + Core Web Vitals as canonical reliability + perf umbrella

> In the context of a B2B SaaS paved-road needing SRE reliability + performance discipline, where Google SRE Workbook SLOs + Core Web Vitals are reliability + perf budgets, I decided SLO + perf budgets + CWV as reliability/performance baseline, to achieve measurable reliability + performance posture, accepting SLO/error-budget operational discipline.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Google SRE Workbook + CWV RUM + size-limit + k6 thresholds** | Industry-standard; free; aligns with our LGTM stack; 0 tokens | Documentation + RUM ingest plumbing |
| Lighthouse synthetic only | Already adopted (0016) | Diverges from field user experience |
| Datadog/New Relic APM | Comprehensive | Paid SaaS; clash AgDR-0003 |
| Bespoke SLO framework | Custom fit | Re-invents Google SRE Workbook |
| SLA-only (no internal SLO) | External commitment | Insufficient for internal release governance |

## Decision

Adopt **Google SRE Workbook (SLI/SLO/error budget) + Core Web Vitals RUM + size-limit bundle budgets + k6 load-test thresholds** as canonical SRE + Performance umbrella, **because** Google SRE Workbook is the canonical free SRE practice reference (used internally at Google + many B2B SaaS), CWV is the documented user-experience metrics standard with industry thresholds, the `web-vitals` library is the canonical RUM SDK, and the combination integrates with our self-hosted LGTM stack (Loki/Grafana/Tempo/Prometheus per AgDR-0123/0124/0125/0127) without paid APM vendor — bespoke SLO frameworks and Lighthouse-synthetic-only lack the field-user-experience signal needed for B2B SaaS reliability governance. 0 tokens.

### 1. API latency SLOs per endpoint class

| Tier | Endpoints | p95 | p99 | Availability |
|---|---|---|---|---|
| A | login, payment, primary CTA | 500ms | 1500ms | 99.9% |
| B | read endpoints | 1s | 3s | 99.5% |
| C | background, async | 5s | n/a | 99% |

Measured 30-day rolling window via Prometheus histogram.

### 2. Error budget policy

```
Error budget = 1 - SLO over 30-day window
If budget exhausted: freeze non-critical features until budget restored
Burn-rate alert at 14.4× (2-hour budget burn)
```

`docs/sre/error-budget-policy.md` documents thresholds + freeze procedure.

### 3. Core Web Vitals RUM

```ts
// apps/web/src/main.tsx (extends AgDR-0024)
import { onLCP, onINP, onCLS } from 'web-vitals';

function send(metric: { name: string; value: number; id: string; rating: string }) {
 navigator.sendBeacon('/api/v1/rum', JSON.stringify(metric));
}

onLCP(send);
onINP(send);
onCLS(send);
```

Backend `/api/v1/rum` ingests into Prometheus histogram. Grafana dashboard per metric.

Thresholds (Google web.dev):
- LCP good ≤ 2.5s, needs-improvement ≤ 4s
- INP good ≤ 200ms, needs-improvement ≤ 500ms
- CLS good ≤ 0.1, needs-improvement ≤ 0.25

### 4. Bundle-size budgets

```json
// apps/web/.size-limit.json
[
 { "path": "dist/assets/index-*.js", "limit": "200 KB", "gzip": true },
 { "path": "dist/assets/*.js", "limit": "500 KB", "gzip": true },
 { "path": "dist/assets/*.css", "limit": "50 KB", "gzip": true }
]
```

CI step `pnpm size-limit` fails PR on regression.

### 5. k6 load-test thresholds (extends AgDR-0143)

```js
// tests/load/smoke.js
import http from 'k6/http';
import { check } from 'k6';

export const options = {
 scenarios: {
 smoke: { executor: 'constant-arrival-rate', rate: 100, timeUnit: '1s', duration: '5m', preAllocatedVUs: 100 },
 },
 thresholds: {
 'http_req_duration{tier:A}': ['p(95)<500'],
 'http_req_duration{tier:B}': ['p(95)<1000'],
 'http_req_failed': ['rate<0.005'],
 },
};
```

### 6. Graceful degradation budget (extends AgDR-0073)

| Outbound dep | Degraded behavior |
|---|---|
| Stripe | queue payment intent, retry; user sees "processing" |
| SMTP | queue mail, retry async |
| LLM | fallback canned response or hide AI feature |

Circuit-breaker open state: error budget contribution × 0.3 (degraded ≠ down).

### 7. Trip wires

- **Customer-facing SLA**: when first commercial commitment, derive SLA = SLO + buffer (5%)
- **Multi-region SLO** if multi-region deploy (separate ADR)
- **Chaos engineering** (Chaos Monkey, Gremlin) if service complexity warrants
- **Synthetic monitoring** (Pingdom, Checkly) if external user perspective needed beyond Lighthouse CI
- **Quarterly capacity planning review** mandatory; document in `docs/sre/capacity-planning.md`

### 8. DORA Four Key Metrics — engineering delivery performance

This umbrella covers **service reliability** (SLI/SLO/error budget). The complementary measure is **engineering delivery performance** captured by **DORA Four Key Metrics** (DevOps Research and Assessment, Google Cloud, annual State-of-DevOps report 2014–2026), which measure the *speed and stability* of the delivery pipeline:

| Metric | Definition | Target tier (Elite per DORA 2025) |
|---|---|---|
| **Lead Time for Changes** | Commit → production deploy duration | < 1 day |
| **Deployment Frequency** | How often production deploys happen | On-demand (multiple per day) |
| **Change Failure Rate (CFR)** | % deploys causing prod incident | 0–15% |
| **Mean Time to Restore (MTTR)** | Time to recover from prod incident | < 1 hour |

**Why DORA in addition to SLO/error-budget**: SLO measures *service quality* (is prod healthy?); DORA measures *delivery quality* (is the team shipping efficiently?). Both are necessary — a team can have great SLOs by deploying rarely (low DORA), or great DORA by accumulating tech debt (poor SLO long-term). Tracked separately, they're complementary signals.

**Sources of the data**:
- Lead Time = Forgejo PR open → merge → deploy timestamp (extract via the Forgejo API per AgDR-0012 + Forgejo Actions per AgDR-0107 deploy success event)
- Deployment Frequency = count of deploys per period from `semantic-release` tags (per AgDR-0108) or Forgejo Actions deploy events
- CFR = count of deploys followed by rollback or incident within N hours (correlate with GlitchTip per AgDR-0126 + audit log per AgDR-0136)
- MTTR = incident open → resolved duration (PagerDuty / Opsgenie acknowledgement → resolution per AgDR-0122 alerting tiers)

**Implementation**: scheduled job (BullMQ per AgDR-0094) emits Prometheus gauges (`dora_lead_time_seconds`, `dora_deployment_frequency_per_day`, `dora_cfr_ratio`, `dora_mttr_seconds`) computed daily; Grafana dashboard (per AgDR-0124) displays trends + DORA tier classification (Elite / High / Medium / Low per DORA 2025 thresholds).

**SPACE framework as cross-reference**: DORA covers *delivery*; **SPACE framework** (Forsgren / Storey 2021 — Satisfaction, Performance, Activity, Communication, Efficiency) covers broader engineering effectiveness including developer satisfaction. Adopt SPACE *survey-based metrics* (quarterly developer survey) as a trip wire if engineering retention or velocity becomes a concern; not v1 default.

**Anti-patterns explicitly forbidden:**
- Tracking only DORA without SLO/error-budget (delivery without reliability = bug factory)
- Tracking only SLO without DORA (reliability without velocity = stagnation)
- Optimizing CFR by deploying less (Goodhart's Law violation — undermines Lead Time + Deploy Freq)
- Manual DORA spreadsheet updates (must be automated from CI/audit/incident systems)
- Customer-visible DORA SLA (DORA is internal engineering metric, not contract)

Cross-references: AgDR-0107 (CI/CD Forgejo Actions deploy events), AgDR-0123 (Prometheus metrics), AgDR-0124 (Grafana DORA dashboard), AgDR-0126 (GlitchTip for CFR correlation), AgDR-0136 (audit log for incident timestamps), AgDR-0108 (semantic-release tags for deploy frequency), AgDR-0122 (alerting tiers for MTTR), AgDR-0155 (PR review process — Lead Time SLA).

External: [DORA State of DevOps 2025 report](https://cloud.google.com/devops/state-of-devops), [SPACE framework (Forsgren/Storey 2021)](https://queue.acm.org/detail.cfm?id=3454124).

## Consequences

### Cost

Google SRE Workbook + CWV + `web-vitals` MIT + `size-limit` MIT + k6 AGPL-3.0 (already adopted) = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Lighthouse synthetic as sole performance signal (RUM is the field truth)
- SLO without error budget policy (governance value lost)
- Bundle size growth without explicit AgDR revision
- Releasing into exhausted error budget (must trigger freeze)
- Outbound dep failure returning 5xx instead of degrading
- Bespoke SLO framework instead of Google SRE Workbook
- Paid APM vendor without AgDR revision justifying spend

### Token budget

McKinley innovation tokens spent: **0**. Google SRE Workbook + CWV + web-vitals are industry-standard free references.

## Baseline & Deviations

**Baseline:** [Google SRE Workbook](https://sre.google/workbook/table-of-contents/) + [Core Web Vitals (web.dev)](https://web.dev/articles/vitals) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260331054534/https://sre.google/workbook/table-of-contents/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| API latency SLO targets | Google SRE Workbook defines SLI/SLO/error-budget framework; targets are workload-specific, no fixed values | Three endpoint tiers: A (login/payment/primary CTA) p95 ≤500ms / p99 ≤1500ms / 99.9%; B (read) p95 ≤1s / p99 ≤3s / 99.5%; C (background) p95 ≤5s / 99% | Concrete tiered values calibrated to B2B SaaS expectations; measured via Prometheus histograms per AgDR-0123 |
| Error budget policy | Workbook describes burn-rate alerting + policy concept | 30-day rolling window; burn-rate alert at 14.4× (2h budget burn); feature-freeze trigger on exhaustion; documented in `docs/sre/error-budget-policy.md` | Concrete burn-rate threshold + freeze procedure operationalises the policy concept |
| CWV measurement | web.dev recommends both lab (Lighthouse) and field (RUM) measurement; thresholds defined (LCP ≤2.5s, INP ≤200ms, CLS ≤0.1) | RUM via `web-vitals` v4 library shipping `onLCP/onINP/onCLS` to `/api/v1/rum` → Prometheus histogram; Lighthouse synthetic retained as complement (AgDR-0142) | RUM is field truth; thresholds adopted as-is from baseline; ingest path uses our LGTM stack (AgDR-0123) instead of paid APM |
| Bundle-size budgets | Not in baseline scope | `size-limit` thresholds: initial JS ≤200KB gzip, total JS ≤500KB gzip, CSS ≤50KB gzip; in `apps/web/.size-limit.json`; CI-enforced | Outside Google SRE Workbook scope; added to cover frontend perf budgets without paid APM |
| Graceful degradation | Workbook covers SLO + circuit-breaker patterns; no formal "degradation budget" concept | Outbound-dep degraded state (Stripe/SMTP/LLM) counted toward error budget at 0.3× weight (degraded ≠ down); circuit breaker (AgDR-0073) open state triggers degradation, not 5xx | Sharper than baseline; explicit weighting prevents "all-or-nothing" 5xx returns when partial service is achievable |
| DORA metrics integration | Workbook covers reliability; DORA covers delivery velocity (complementary) | Added §8 DORA Four Key Metrics tracking (Lead Time / Deploy Freq / CFR / MTTR) emitted as Prometheus gauges from BullMQ scheduler; Grafana dashboard with Elite/High/Medium/Low tiering | Complements SLO with delivery-quality signal; both must be tracked (reliability without velocity = stagnation; velocity without reliability = bug factory) |

## Artifacts

- Error budget policy: `docs/sre/error-budget-policy.md`
- SLO definitions: `deploy/prometheus/slo-rules.yaml`
- CWV RUM ingest: `apps/web/src/main.tsx` + `apps/api/src/rum/rum.controller.ts`
- Bundle config: `apps/web/.size-limit.json`
- k6 thresholds: `tests/load/*.js`
- Capacity planning: `docs/sre/capacity-planning.md`
- Extends: AgDR-0142 (extend Lighthouse with CWV RUM + bundles), AgDR-0123 (histogram conventions), AgDR-0073 (degradation budget)

External sources:

- [Google SRE Workbook (free online)](https://sre.google/workbook/table-of-contents/)
- [Google SRE Book (foundations)](https://sre.google/sre-book/table-of-contents/)
- [Core Web Vitals (LCP / INP / CLS)](https://web.dev/articles/vitals)
- [web-vitals library v4 (Google)](https://github.com/GoogleChrome/web-vitals)
- [size-limit library](https://github.com/ai/size-limit)
- [k6 load testing](https://k6.io/docs/)
- [Apdex (legacy supplementary metric) — Wikipedia](https://en.wikipedia.org/wiki/Apdex)
