---
id: AgDR-0143
timestamp: 2026-05-07T09:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: AGPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: script
    invocation: automated
    script: templates/tests/load/smoke.js
---

# k6 OSS as the load testing tool — smoke in CI, full runs on-demand

> In the context of a paved-road needing load testing with CI integration, where k6 OSS is load testing tool, I decided k6 OSS with smoke tests in CI and full runs on-demand, to achieve CI-blocking baseline plus full-load coverage on demand, accepting k6's JS DSL learning curve.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **k6 OSS + smoke in CI + on-demand full runs** | Grafana Labs first-party (~30k stars); TS-native v0.57+; single Go binary; native Prometheus Remote Write + OTel + Tempo correlation; 2 official GH Actions; thresholds; AGPL-3.0 OSS; zero boundary tokens (Grafana stack reuse) | Single-instance OSS (distributed = k6 Operator K8s or Cloud paid); AGPL on tool binary (no distribution = no obligation); CI thresholds = anti-pattern unless soft |
| Gatling | Mature; powerful scenario DSL; Apache-2.0 OSS subset | JVM heavy; Scala/Java or JS-via-GraalVM (boundary token cost); distributed runs paywalled (Gatling Enterprise); weaker Grafana-native correlation |
| Artillery | Node-native (TS shop alignment); Playwright integration nice; MPL-2.0 | Weaker Grafana Prometheus/Tempo correlation; weaker first-party CI actions; Artillery Pro single-vendor risk (OSS+Fargate cloud only) |
| Locust | Python ecosystem; distributed master/worker built-in; MIT | Python in TS-only shop violates AgDR-0008 boundary; no advantage over k6 for HTTP/REST |
| JMeter | Mature; many plugins; Apache-2.0 | XML config maintainability tax; JVM heavy; no TS or Grafana-native alignment |
| Vegeta / wrk / hey | Tiny binaries; ad-hoc smoke benches | Not scenario-based; no thresholds; no Grafana integration; not appropriate for paved-road perf budgets (retained as dev-loop CLIs only, sub-paved-road) |
| k6 OSS in CI on every PR with hard thresholds | Catches regressions early in theory | k6 docs explicitly warn against this; flaky on shared GH runners (no perf SLA); threshold theatre anti-pattern |
| No load testing tool at all (SLO + synthetic only) | Maximum simplicity; SRE-Book-aligned | Loses pre-launch/pre-migration hypothesis-validation capability; trip wire scenarios (Black Friday, big customer onboarding) need it |

## Decision

Adopt the following load testing setup (paved road v1) **because** k6 is the only tool that scores zero boundary tokens against the existing Grafana + Docker Compose + Forgejo Actions + TS-strict stack while remaining OSS, and the smoke-in-CI / full-on-demand split avoids the threshold-theatre and CI-cost anti-patterns the k6 maintainers themselves warn against:

1. **Tool: k6 OSS (AGPL-3.0)** — single Go binary, Docker image `grafana/k6:latest`, TypeScript-native scripts (no transpile step needed since v0.57).
2. **Scripts location: `tests/load/` in repo** — TS files, shared helpers in `tests/load/lib/`, scenarios per feature in `tests/load/scenarios/`.
3. **CI smoke test on every PR**: 1-2 VUs, ≤60s, **soft thresholds (warn-only, no merge block)** via `grafana/run-k6-action`. Purpose = catch regressions in critical-path API contracts (golden-path login → dashboard load → core mutation), not capacity validation.
4. **Full load runs on-demand**:
 - Manual trigger via `workflow_dispatch` GitHub Action with environment selector (`staging` | `prod-readonly`).
 - Pre-launch playbook step before any flagged-rollout > 10% of tenants.
 - Pre-migration playbook step before destructive Postgres migrations.
 - Executed locally in Docker (`grafana/k6:latest`) against staging or read-only prod replica.
5. **Output: Prometheus Remote Write to existing Mimir** (AgDR-0129 reuse) via `xk6-output-prometheus-remote` build, plus OTel output for Tempo trace correlation. Dashboards in Grafana under `k6 Load Tests` folder.
6. **Capacity planning stays on real-traffic SLOs** (Google SRE Book ch. 18 + 27): p95/p99 latency + error budget burn-rate alerts on production telemetry from AgDR-0129. Separate future AgDR will formalize SLOs + burn-rate alerts.
7. **Trip wires documented**:
 - **Grafana Cloud k6 (paid)** if distributed load beyond single OVH runner becomes necessary, OR if managed scheduling preferred over on-demand playbook.
 - **Synthetic monitoring AgDR** (Grafana Cloud Synthetic Monitoring k6-powered, free 10k execs/mo) for continuous availability/latency probing — adjacent to but distinct from load testing.
 - **k6 Operator** if/when adopting Kubernetes (currently AgDR-0100 = Docker Compose).

## Consequences

### Repo layout

```
tests/
 load/
 lib/
 env.ts # base URL, auth helpers
 thresholds.ts # named threshold presets (smoke, baseline, stress)
 scenarios/
 smoke-login.ts # CI smoke: login → dashboard
 smoke-core.ts # CI smoke: core API mutation
 full-baseline.ts # on-demand: 50 VUs ramp, 10min
 full-stress.ts # on-demand: 500 VUs ramp, 30min
```

### Smoke script (TS-native, runs in CI)

```typescript
// tests/load/scenarios/smoke-login.ts
import http from 'k6/http';
import { check, sleep } from 'k6';
import { baseUrl, loginAs } from '../lib/env';

export const options = {
 vus: 2,
 duration: '45s',
 thresholds: {
 http_req_failed: ['rate<0.01'],
 http_req_duration: ['p(95)<800'],
 },
};

export default function  {
 const token = loginAs('smoke@example.com');
 const res = http.get(`${baseUrl}/api/v1/dashboard`, {
 headers: { Authorization: `Bearer ${token}` },
 });
 check(res, { 'dashboard 200': (r) => r.status === 200 });
 sleep(1);
}
```

### Forgejo Actions PR smoke (soft, no merge block)

```yaml
#.forgejo/workflows/k6-smoke.yml
name: k6 smoke
on:
 pull_request:
 paths: ['apps/api/**', 'tests/load/**']
jobs:
 smoke:
 runs-on: ubuntu-latest
 continue-on-error: true # soft: warn only, never block merge
 steps:
 - uses: actions/checkout@v4
 - uses: grafana/setup-k6-action@v1
 - uses: grafana/run-k6-action@v1
 with:
 path: tests/load/scenarios/smoke-*.ts
 flags: --quiet
```

### On-demand full run (workflow_dispatch)

```yaml
#.forgejo/workflows/k6-full.yml
name: k6 full load
on:
 workflow_dispatch:
 inputs:
 scenario:
 type: choice
 options: [full-baseline, full-stress]
 env:
 type: choice
 options: [staging, prod-readonly]
jobs:
 full:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - uses: grafana/setup-k6-action@v1
 - uses: grafana/run-k6-action@v1
 with:
 path: tests/load/scenarios/${{ inputs.scenario }}.ts
 env:
 K6_PROMETHEUS_RW_SERVER_URL: ${{ secrets.MIMIR_REMOTE_WRITE_URL }}
 K6_OUT: experimental-prometheus-rw
 TARGET_ENV: ${{ inputs.env }}
```

### Token budget

McKinley innovation tokens spent: **0**. Grafana + Docker + Forgejo Actions + TS-strict already committed. k6 = segment-boring (~30k stars, Grafana Labs first-party, AGPL-3.0 OSS).

## Baseline & Deviations

**Baseline:** [Grafana k6 — Automated performance testing guidance](https://grafana.com/docs/k6/latest/testing-guides/automated-performance-testing/) + [Grafana k6 — Performance testing with GitHub Actions](https://grafana.com/blog/2024/07/15/performance-testing-with-grafana-k6-and-github-actions/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260314055901/https://grafana.com/docs/k6/latest/testing-guides/automated-performance-testing/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Threshold posture in CI | k6 docs encourage configuring thresholds that fail the run | Soft thresholds — `continue-on-error: true` on PR smoke, no merge block | Mitigates the threshold-theatre anti-pattern (Nygard *Release It!* + Grafana automation guide); real SLO burn-rate alerts are the primary perf signal |
| Output backend | k6 supports many outputs; cloud / Prometheus / InfluxDB equally promoted | Prometheus Remote Write via `xk6-output-prometheus-remote` to existing Mimir + OTel for Tempo | Reuses AgDR-0129 Grafana stack; zero new boundary token |
| Distributed execution | k6 docs point to k6 Operator (K8s) or Grafana Cloud k6 for distributed load | Single-instance OSS only v1; distributed deferred to trip wire | OVH Docker Compose stack (AgDR-0100) does not run K8s; single OVH box is sufficient for v1 hypothesis-validation scope |
| Continuous performance probing | Grafana publishes synthetic monitoring as adjacent k6 use-case | Deferred to a separate future AgDR | Load testing scope is pre-launch/pre-migration hypothesis-validation; continuous probing is a distinct concern not collapsed here |

## Artifacts

- Scripts: `tests/load/scenarios/*.ts`
- Shared lib: `tests/load/lib/*.ts`
- CI smoke: `.forgejo/workflows/k6-smoke.yml`
- On-demand full: `.forgejo/workflows/k6-full.yml`
- Runbook: `docs/runbooks/load-testing.md` (when to trigger full runs, how to read Mimir dashboards, threshold tuning)

External sources:

- [Grafana k6 OSS landing page](https://grafana.com/oss/k6/)
- [k6 + GitHub Actions blog (Grafana official)](https://grafana.com/blog/2024/07/15/performance-testing-with-grafana-k6-and-github-actions/)
- [grafana/k6-example-github-actions](https://github.com/grafana/k6-example-github-actions)
- [grafana/xk6-output-prometheus-remote](https://github.com/grafana/xk6-output-prometheus-remote)
- [grafana/xk6-output-opentelemetry](https://github.com/grafana/xk6-output-opentelemetry)
- [k6 TypeScript & ECMAScript native support (Grafana blog)](https://grafana.com/blog/new-grafana-k6-features-typescript-support-async-apis-for-browser-and-more/)
- [k6 — automated performance testing guidance (smoke vs full)](https://grafana.com/docs/k6/latest/testing-guides/automated-performance-testing/)
- [Grafana Cloud Synthetic Monitoring powered by k6](https://grafana.com/whats-new/2024-04-29-grafana-cloud-synthetic-monitoring-powered-by-k6/)
- [grafana/k6-operator (K8s distributed)](https://github.com/grafana/k6-operator)
- [Google SRE Book — Software Engineering in SRE (ch. 18)](https://sre.google/sre-book/software-engineering-in-sre/)
- [Google SRE Book — Reliable Product Launches at Scale (ch. 27)](https://sre.google/sre-book/reliable-product-launches/)
- [Google SRE Workbook — Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/)
