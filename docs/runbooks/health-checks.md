---
title: 'Health checks'
description: 'Liveness / readiness / deep health endpoints and what each drives, per AgDR-0072.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0072', 'AgDR-0070']
---

# Health checks

The API exposes a Terminus-based health stack (AgDR-0072) with a deliberate
live / ready / deep split. Implementation: `apps/api/src/health/`.

| Endpoint            | 200 when                                                               | Drives                                      |
| ------------------- | ---------------------------------------------------------------------- | ------------------------------------------- |
| `GET /health/live`  | the process is physically up                                           | container/orchestrator **restart** decision |
| `GET /health/ready` | `ReadinessService.isReady()` **and** Postgres responds (503 otherwise) | load-balancer **traffic-routing** decision  |
| `GET /health/deep`  | Postgres **and** Redis **and** SeaweedFS all respond                   | full diagnostic (IP-restrict in prod)       |

## Why `/ready` excludes Redis + SeaweedFS

`/ready` checks only the readiness flip + Postgres. Redis/SeaweedFS are excluded
on purpose: a Redis hiccup must not mark every backend not-ready at once
(cascading restart). `/health/deep` captures the full dependency state for
ops/debugging.

## Operating

- The orchestrator / Caddy probes `/health/live` for the restart decision and
  `/health/ready` for the routing decision.
- During deploy/shutdown, `/ready` flips to 503 to drain — see
  [graceful-shutdown.md](graceful-shutdown.md).
- `/health/deep` reveals dependency status — keep it IP-restricted in prod.
