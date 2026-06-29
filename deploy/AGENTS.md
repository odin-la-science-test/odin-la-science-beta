# OLS Infrastructure — AGENTS.md

Inherits the root [AGENTS.md](../AGENTS.md).

**MANDATORY**: read [README.md](README.md) before changing any infra.

## Landmarks

- **Docker Compose**: stacks under `compose/` (prod `compose/docker-compose.yml` — the canonical observability stack, Prometheus/Grafana/Loki/Tempo/Alertmanager + GlitchTip, is embedded here, not split out, per AgDR-0126; plus split stacks `.llm.yml`, `.ntfy.yml`); `forgejo/compose.yml` for the forge
- **Caddy**: config lives on the server at `/etc/caddy/Caddyfile` (not in this repo); see `caddy/Caddyfile` for the source
- **Deploy scripts**: `compose/` + CI workflows (`.forgejo/workflows/{api,web}-deploy.yml`)
- **Images**: Forgejo registry (`forgejo.odinlascience.fr/odin-la-science/ols-*`) — no `build:` in prod, images are pre-built by CI
- **Server**: `/opt/ols/` (docker-compose + `.env`)
- **Secrets**: OVHcloud Secret Manager / OKMS (AgDR-0105, **deployed** — NOT OpenBao, which is the rejected fallback). Endpoint `OVH_SECRET_MANAGER_ADDR` is in `/opt/ols/.env`; the mTLS access cert/key/CA live under `/opt/ols/okms/` (root-only). Three layers (who-consumes rule): **app-code secrets** (JWT/TOTP/API keys) → OVH SM via Vault-KV2 over mTLS; **service-container secrets** (Postgres/Valkey/GlitchTip/Grafana) → Docker Compose `secrets:` / the `just *-bootstrap-env` `.env.*` files; **non-secret config** → `.env`. Read/write/rotate pattern + secret-path convention: paved-road runbook `fragments/runbooks/ovh-secret-manager-okms.md` in `../sensa-paved-road/` (AgDR-0105 / AgDR-0069).

## Where to find what

| Need                                 | Location                                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Commands (deploy, restart, logs)     | [README.md](README.md)                                                                                   |
| SSH prod access                      | `AGENTS.local.md` (gitignored override) → SSH prod section                                               |
| Config + service-container secrets   | `/opt/ols/.env` + Docker Compose secrets on the server (never committed)                                 |
| App-code secrets (JWT/TOTP/API keys) | OVHcloud Secret Manager (OKMS mTLS) — endpoint in `/opt/ols/.env`, certs `/opt/ols/okms/`; see Landmarks |
