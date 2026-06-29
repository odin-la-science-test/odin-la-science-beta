---
title: 'Graceful shutdown'
description: 'How the API drains traffic on SIGTERM before exiting, per AgDR-0070.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0070', 'AgDR-0072']
---

# Graceful shutdown

On `SIGTERM`/`SIGINT` the API drains in-flight work before exiting (AgDR-0070).
Implementation: `apps/api/src/main.ts`.

## Sequence

1. `SIGTERM`/`SIGINT` received → `ReadinessService.markNotReady('… draining')`.
2. `GET /health/ready` immediately returns **503** → the load balancer stops
   routing new traffic to this instance.
3. `app.enableShutdownHooks()` then closes the Nest app cleanly (lifecycle hooks
   close DB / Redis / queue connections).
4. In-flight requests finish; the process exits.

## Operating

- Give the container a stop grace period long enough to drain (the compose /
  orchestrator `stop_grace_period`); too short and in-flight requests are cut off.
- Rolling deploys rely on this: the new instance becomes `/health/ready` before
  the old one finishes draining.
- Liveness (`/health/live`) stays `200` during drain — do **not** restart a
  draining instance. See [health-checks.md](health-checks.md).
