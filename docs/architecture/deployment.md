---
title: 'Deployment topology'
description: 'How OLS is deployed — single OVH VPS, Docker Compose, Caddy edge, Forgejo CI.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0147']
---

# Deployment topology

Deployment view (arc42 §7, per [AgDR-0147](../agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)).
Derived from `deploy/`. Production today is **single-server**: the Compose stacks
run on one OVH VPS under `/opt/ols/`; `deploy/k3s` + `deploy/tofu` are the
multi-node evolution path, not the current production target.

```mermaid
flowchart TB
  subgraph net[Internet]
    users[Users / phones]
    ci[Forgejo CI runner<br/>self-hosted]
  end

  subgraph vps[OVH VPS — single server, /opt/ols]
    caddy[Caddy :443<br/>TLS, *.odinlascience.fr]
    subgraph stacks[Docker Compose stacks]
      app[frontend + backend]
      stores[(Postgres + Valkey + SeaweedFS)]
      platform[LiteLLM · Forgejo · observability · ntfy]
    end
  end

  object[(Object storage<br/>wal-g / restic backups)]

  users -->|HTTPS| caddy
  caddy --> app
  app --> stores
  ci -->|SSH: docker compose up| vps
  stores -.->|WAL archive + snapshots| object
```

## Notes

- **Edge** — Caddy terminates TLS and routes the public hostnames (`deploy/caddy/`).
- **Runtime** — Docker (AgDR-0029) + Docker Compose (AgDR-0030) on an OVH host
  (AgDR-0049). Production files live in `/opt/ols/` (`docker-compose.yml` + `.env`).
- **CI/CD** — Forgejo self-hosted runner builds and deploys over SSH (`.forgejo/workflows/`),
  pulling images from the Forgejo container registry (AgDR-0106).
- **Provisioning & hardening** — OpenTofu (`deploy/tofu`, AgDR-0101) + Ansible
  (`deploy/ansible`); host hardening via CIS baseline + fail2ban (`deploy/fail2ban`,
  `deploy/host-baseline`, AgDR-0132).
- **Backups** — wal-g (WAL archiving → object storage) + restic + `pg-back`; restore
  procedure in [`../how-to/dr-wal-restore.md`](../how-to/dr-wal-restore.md).
- **Evolution** — `deploy/k3s` + `deploy/keda` exist for a future multi-node /
  autoscaled topology; see [`risks.md`](risks.md) (single-server SPOF).
