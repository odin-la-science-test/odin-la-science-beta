---
title: 'Error budget policy'
description: 'OLS reliability governance / error-budget policy attached to the API availability SLO, per AgDR-0130.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0130', 'AgDR-0144']
---

# Error budget policy

OLS's reliability governance, per **AgDR-0130** (Google SRE Workbook). This is the
operational policy attached to the API availability SLO; the alerting rules that
enforce it live in [`deploy/compose/monitoring/alerts/slo.yml`](../../deploy/compose/monitoring/alerts/slo.yml)
and the underlying SLI metric (`http_request_duration_seconds`) is emitted by the
`HttpMetricsInterceptor` (`apps/api/src/metrics/`).

## Service Level Objective (SLO)

| SLI                                                                              | Objective | Window         | Error budget |
| -------------------------------------------------------------------------------- | --------- | -------------- | ------------ |
| API availability — share of inbound HTTP requests answered with a non-5xx status | **99.5%** | 30-day rolling | **0.5%**     |

Latency is tracked as a secondary SLI (recording rules `job:slo_api_latency_seconds:p95_5m` / `p99_5m`; tier-B targets p95 ≤ 1s, p99 ≤ 3s) but is not yet a pager — availability burn-rate is the primary signal. Per-endpoint tiers (A: login/primary CTA 99.9%; B: reads 99.5%; C: background 99%) are an AgDR-0130 refinement deferred until traffic justifies splitting the SLO.

## Burn-rate alerting

Multi-window, multi-burn-rate (SRE Workbook). Each alert AND-s a long and a short window so a transient spike does not page and a recovered incident clears quickly. Threshold for a window = `burn_rate × error_budget`.

| Alert                           | Burn rate | Windows  | Severity         | Meaning                                     |
| ------------------------------- | --------- | -------- | ---------------- | ------------------------------------------- |
| `OlsApiErrorBudgetBurnFast`     | 14.4×     | 1h + 5m  | critical (page)  | ~2% of the 30-day budget spent in 1h        |
| `OlsApiErrorBudgetBurnMedium`   | 6×        | 6h + 30m | critical (page)  | ~5% of the budget spent in 6h               |
| `OlsApiErrorBudgetBurnSlow`     | 3×        | 1d + 2h  | warning (ticket) | gradual erosion                             |
| `OlsApiErrorBudgetBurnVerySlow` | 1×        | 3d + 6h  | warning (ticket) | spending at exactly the SLO limit, no slack |

## Policy: what happens when the budget burns

1. **Budget healthy** (≥ 25% remaining over the trailing 30 days): normal release cadence.
2. **Fast/medium burn alert (critical)**: treat as an incident — page, diagnose, mitigate. Pause non-critical deploys to the affected service until the burn stops.
3. **Budget exhausted** (0% remaining over 30 days): **freeze all non-critical feature releases**; only reliability fixes (bugfixes, rollbacks, capacity) ship until the budget recovers above 25%. Reliability work takes priority over feature work.
4. **Slow/very-slow burn (warning)**: open a ticket; address the recurring error class within the sprint before it becomes a fast burn.

## Notes

- The SLO and budget are an internal engineering target, **not** a customer SLA. A customer-facing SLA, if ever committed, derives from this SLO plus a buffer (AgDR-0130 trip wire).
- Alerts are inert until the API is deployed and serving traffic (no metric series → no alert), then activate automatically.
- Review the objective quarterly; tighten or split into per-endpoint tiers as real traffic patterns emerge.
