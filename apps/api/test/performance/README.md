# Performance tests — k6

## Mandatory execution order

```
smoke → average-load → stress → spike → soak (manual only)
```

Never run stress/spike without a valid average-load baseline.

## Local execution

```bash
# Smoke (sanity check, ~15s)
k6 run test/performance/smoke.k6.js -e BASE_URL=http://localhost:8081

# Average-load (baseline, ~2.5 min)
k6 run test/performance/average-load.k6.js -e BASE_URL=http://localhost:8081 -e AUTH_TOKEN=<token>

# Stress (saturation, ~5 min)
k6 run test/performance/stress.k6.js -e BASE_URL=https://staging.odinlascience.fr -e AUTH_TOKEN=<token>

# Spike (resilience, ~2 min)
k6 run test/performance/spike.k6.js -e BASE_URL=https://staging.odinlascience.fr
```

## Target SLOs (EBSE performance-testing guide)

| Metric            | Threshold |
| ----------------- | --------- |
| P95 API latency   | < 500ms   |
| P99 API latency   | < 1000ms  |
| Error rate (load) | < 1%      |
| TTFB              | < 800ms   |

## CI

- `smoke` and `average-load` : triggered by the `performance.yml` workflow on PR to staging
- `stress` and `spike` : `performance.yml` workflow on weekly schedule
- `soak` : to be run manually before a major release
