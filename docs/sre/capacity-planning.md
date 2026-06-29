---
title: 'Capacity planning'
description: 'SLO / error-budget-driven scaling triggers for OLS, per AgDR-0130.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0130']
---

# Capacity planning

OLS runs single-server today (one OVH VPS, Docker Compose). Capacity decisions are
driven by the SLOs + error budget (AgDR-0130) — see
[error-budget-policy.md](error-budget-policy.md) and the SRE calendar
([calendar.md](calendar.md)).

## Signals to watch (Prometheus / Grafana)

- API latency vs the SLO; error rate burning the budget.
- Host CPU / memory / disk (node-exporter, cadvisor); Postgres connections + slow
  queries (postgres-exporter); Redis memory (redis-exporter).

## Scaling triggers

- Sustained budget burn or resource saturation → scale the VPS up (vertical) first.
- Beyond single-server limits → the multi-node path (`deploy/k3s` + `deploy/keda`),
  see [../architecture/risks.md](../architecture/risks.md) (single-server SPOF) and
  [../architecture/deployment.md](../architecture/deployment.md).
- `[PO/ops]` Set concrete thresholds + a review cadence once real traffic exists.
