---
title: 'Metabase analytics'
description: 'Self-hosted Metabase over Postgres for product analytics, per AgDR-0149.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0149']
---

# Metabase analytics

Metabase (AgDR-0149) provides product analytics over the OLS Postgres
domain-event data. Deployed as a split stack (`deploy/compose/docker-compose.metabase.yml`):
`metabase/metabase:latest`, bound to `127.0.0.1:3301` (localhost-only; Caddy fronts
it for external access), health at `/api/health`, config via `metabase.env`.

## Operating

- **Access**: through the Caddy-fronted hostname, or an SSH tunnel to `127.0.0.1:3301`.
- **Data**: reads the OLS Postgres (domain events) for dashboards — use a read-only
  analytics DB role.
- **Creds** (admin account, DB connection): in `metabase.env` → `[PO/vault]`, not in the repo.
- **Restart**: `cd /opt/ols && docker compose -f docker-compose.metabase.yml restart`.
