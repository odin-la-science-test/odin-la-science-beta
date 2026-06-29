---
title: 'Containers (C4 level 2)'
description: 'OLS deployable units and how they communicate, per AgDR-0147.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs: ['AgDR-0147']
---

# Containers (C4 level 2)

Per [AgDR-0147](../agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md):
informal Mermaid `flowchart` with C4 vocabulary. The **Container** level — the
deployable units inside the OLS box from [`context.md`](context.md). Derived
from `deploy/compose/` (the actual stacks). Per-container internals (Component
level) are added under `components/<container>.md` only where they add value.

```mermaid
flowchart TB
  user[Student / Researcher / Guest]

  subgraph edge[Edge]
    caddy[Caddy<br/>reverse proxy + TLS]
  end

  subgraph app[Application]
    web[Frontend<br/>React SPA - Vite build]
    api[Backend<br/>NestJS API]
  end

  subgraph data[Data stores]
    pg[(Postgres<br/>Prisma + RLS)]
    redis[(Valkey<br/>cache + sessions)]
    seaweedfs[(SeaweedFS<br/>S3 object storage)]
  end

  subgraph platform[Platform services]
    litellm[LiteLLM<br/>LLM proxy]
    forgejo[Forgejo<br/>git + CI + registry]
    walg[wal-g + pg-backup<br/>PITR backups]
  end

  subgraph obs[Observability]
    prom[Prometheus + Alertmanager]
    graf[Grafana]
    loki[Loki - logs]
    tempo[Tempo - traces]
    glitchtip[GlitchTip - errors]
    ntfy[ntfy - push]
  end

  user --> caddy
  caddy --> web
  caddy --> api
  web -->|REST - typed client| api
  api --> pg
  api --> redis
  api --> seaweedfs
  api -->|AI features| litellm
  litellm -->|Anthropic / OpenRouter| ext[(LLM providers)]
  api -->|spans + logs + metrics| obs
  walg -.->|archives WAL| pg
  prom -->|alerts| ntfy
```

## Notes

- **Edge** — Caddy terminates TLS and reverse-proxies the static frontend and the API
  (`deploy/caddy/Caddyfile`).
- **Application** — React SPA (Vite, AgDR-0024) + NestJS API (AgDR-0067). The web app
  talks to the API through the generated typed client (orval, AgDR-0080).
- **Data** — Postgres with Prisma + row-level security (AgDR-0135); Valkey for
  cache/sessions (`valkey/valkey:8-alpine`, the BSD-3 / Linux-Foundation OSS Redis
  fork per AgDR-0091 — RESP drop-in, Compose service still named `redis`); SeaweedFS
  for S3-compatible object storage (AgDR-0090; the app S3 client is still the
  minio-js–based `MinioService`).
- **Platform** — LiteLLM brokers all LLM traffic to Anthropic/OpenRouter (AgDR-0174);
  Forgejo hosts git, CI runners, and the container registry (AgDR-0106); wal-g performs
  PITR backups (see [`../how-to/dr-wal-restore.md`](../how-to/dr-wal-restore.md)).
- **Observability** — Prometheus + Alertmanager (alerts routed to ntfy, AgDR-0170),
  Grafana dashboards, Loki logs, Tempo traces, GlitchTip error tracking.
- Additional opt-in stacks live in `deploy/compose/` (Metabase analytics, Unleash
  feature flags, SonarQube, Pact broker, Turbo remote cache) — added to this diagram
  when they become load-bearing for an architectural conversation.
