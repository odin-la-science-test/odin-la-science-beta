# OLS Infrastructure

Deployment infrastructure for Odin La Science.

## Architecture

```
odinlascience.fr (80/443)
        |
   Reverse proxy (SSL auto)
        |
   Frontend (port 8081)
     /         \
  /api/*      /ws/*
     \         /
   Backend (port 8080)
    /     |      \
  DB    Cache  File storage
```

| Role             | Technology                |
| ---------------- | ------------------------- |
| Reverse proxy    | Caddy                     |
| Frontend         | Nginx (static container)  |
| Backend          | NestJS                    |
| DB               | PostgreSQL                |
| Cache / sessions | Redis                     |
| File storage     | SeaweedFS (S3-compatible) |

## Local development

### Prerequisites

- Node.js 22+
- Docker Desktop (must be running before starting)
- Make (`scoop install make` on Windows)

### Start

```bash
cd deploy/compose
make dev
```

Starts everything at once: Docker infra (PostgreSQL, Redis, MinIO) + backend (port 8081) + frontend (port 3000).

`Ctrl+C` to stop everything.

### Make commands

| Command      | Description                                   |
| ------------ | --------------------------------------------- |
| `make dev`   | Start everything (infra + backend + frontend) |
| `make infra` | Start Docker infra only                       |
| `make stop`  | Stop the infra                                |
| `make reset` | Stop the infra and delete all data            |
| `make logs`  | Infra logs                                    |

### Local URLs

| Service       | URL                             |
| ------------- | ------------------------------- |
| Frontend      | <http://localhost:3000>         |
| Backend API   | <http://localhost:8080>         |
| Swagger       | <http://localhost:8080/swagger> |
| MinIO Console | <http://localhost:9001>         |

### Dev credentials

| Service    | User         | Password     |
| ---------- | ------------ | ------------ |
| PostgreSQL | `postgres`   | `postgres`   |
| Redis      | —            | `redis`      |
| MinIO      | `minioadmin` | `minioadmin` |

---

## Production server

- **IP** : 137.74.16.99
- **OS** : Debian (Trixie)
- **Docker** : v29.3.1
- **Caddy** : reverse proxy with automatic SSL (Let's Encrypt)
- **Files** : `/opt/ols/` (docker-compose.yml + `.env` for prod + `.env.staging` for the isolated `ols-staging` project — #399; staging deploys read it via `--env-file`)

### Connection

```bash
ssh debian@137.74.16.99
```

### Docker commands

```bash
cd /opt/ols

# List containers
docker compose ps

# Logs for a service
docker logs ols-backend -f --tail 50
docker logs ols-frontend -f --tail 50

# Restart a service / everything
docker compose restart backend
docker compose down && docker compose up -d

# View the current .env
cat /opt/ols/.env
```

---

## CI/CD & Deployment

### Automatic pipeline

Every push to `main` (monorepo) triggers the Forgejo workflows `api-deploy` / `web-deploy` (based on the modified paths):

1. Build the Docker image
2. Push to the Forgejo registry (`forgejo.odinlascience.fr/odin-la-science/ols-backend` | `ols-frontend`)
3. SSH into the prod server (key `DEPLOY_SSH_KEY`)
4. Update the `.env` from Forgejo secrets
5. `docker compose pull` (registry auth via `PACKAGES_TOKEN`) + `docker compose up -d`

Workflows can also be triggered manually (Forgejo Actions → `workflow_dispatch`).

> **Branch protection** : Direct pushes to `main` are forbidden. All changes go through a PR approved by an admin.

### Git workflow

```
feature/xxx  →  staging  →  main (prod)
                  ↓            ↓
          staging.odinlascience.fr    odinlascience.fr
```

- **feature/** : development on feature branches
- **staging** : merges features, auto-deploys to <https://staging.odinlascience.fr> (fully isolated `ols-staging` compose project — its own postgres/redis/object-store, AgDR-0109)
- **main** : merge staging → main via PR, auto-deploy to prod, auto-tag version (v0.1.0, v0.2.0...)

### GitHub Actions runners (self-hosted)

2 systemd runners on the VPS: `ols-prod-runner` and `ols-prod-runner-2`.

**MemoryMax: 3 GB per runner** (override in `/etc/systemd/system/actions.runner.*.service.d/limits.conf`)

Why 3 GB per runner: the VPS has **45 GiB RAM / 12 vCPU / 296 GB disk** (verified
2026-05-30; ~10 GiB used, ~35 GiB available with the full Docker stack running), so
the cap is a per-runner fairness bound, not a scarcity one. 2 runners × 3 GB = 6 GB
theoretical; CodeQL (scheduled Monday 0:37) runs alone with ample headroom.

If a runner is OOM-killed: `sudo systemctl restart actions.runner.Odin-La-Science.ols-prod-runner.service`
Do not increase MemoryMax without upgrading the VPS (currently 45 GiB RAM / 12 vCPU, per the figures above).

### Deployment secrets

| Secret           | Description                    |
| ---------------- | ------------------------------ |
| `DEPLOY_HOST`    | Server IP (`137.74.16.99`)     |
| `DEPLOY_USER`    | SSH user (`debian`)            |
| `DEPLOY_SSH_KEY` | SSH private key for deployment |

### First deployment

1. Configure all GitHub secrets on both repos (generate passwords with `openssl rand -base64 24`)
2. Configure branch protection on all 3 repos
3. Merge changes to `main` → automatic deploy
4. Prisma applies migrations and `pnpm prisma db seed` inserts the admin accounts
5. Log in with `contact@odinlascience.fr` and the password set during seed (see local `.env` — variable `ADMIN_PASSWORD` or generated by `openssl rand -base64 18`)
6. **Change the admin password immediately**

### Rollback

If a deploy breaks prod:

```bash
/opt/ols/scripts/rollback.sh backend
/opt/ols/scripts/rollback.sh frontend
```

### Staging commands

```bash
# Staging logs
docker logs ols-backend-staging -f --tail 50
docker logs ols-frontend-staging -f --tail 50

# Reset staging DB (without touching prod). Staging runs its OWN isolated
# postgres container (`ols-staging-postgres`, project `ols-staging`) with its own
# `ols` database per the AgDR-0109 overlay — so reset it inside that container,
# NOT against the prod `postgres` container.
docker exec -i ols-staging-postgres psql -U postgres -d postgres \
  -c 'DROP DATABASE ols WITH (FORCE); CREATE DATABASE ols;'
docker restart ols-backend-staging
```

---

## Environment variables

Production variables are injected at deploy time from the **Forgejo secrets** of the repository (monorepo); runtime secrets on the server live in `~/.ols.env` (never committed).

**To modify them:** Forgejo → the repository → Settings → Actions → Secrets

> Secrets must be identical on both repos. Remember to update both when you change a value.

### Database & cache

| Secret              | Description         | Example       |
| ------------------- | ------------------- | ------------- |
| `POSTGRES_DB`       | Database name       | `ols`         |
| `POSTGRES_USER`     | PostgreSQL user     | `ols_app`     |
| `POSTGRES_PASSWORD` | PostgreSQL password | _(generated)_ |
| `REDIS_PASSWORD`    | Redis password      | _(generated)_ |

### File storage (SeaweedFS)

S3 object storage backed by SeaweedFS in prod/staging; the credential env vars keep their `MINIO_*` names (the S3 client is unchanged).

| Secret                | Description                | Example       |
| --------------------- | -------------------------- | ------------- |
| `MINIO_ROOT_USER`     | Object-storage S3 user     | `olsadmin`    |
| `MINIO_ROOT_PASSWORD` | Object-storage S3 password | _(generated)_ |

### Authentication

| Secret       | Description                    | Example                   |
| ------------ | ------------------------------ | ------------------------- |
| `JWT_SECRET` | JWT token signing key (base64) | `openssl rand -base64 32` |

### Network

| Secret                 | Description                                 | Current value                                               |
| ---------------------- | ------------------------------------------- | ----------------------------------------------------------- |
| `APP_PORT`             | Internal frontend port (Caddy in front)     | `8081`                                                      |
| `CORS_ALLOWED_ORIGINS` | Allowed origins (comma-separated)           | `https://odinlascience.fr,https://staging.odinlascience.fr` |
| `FRONTEND_URL`         | Frontend URL (email links, OAuth redirects) | `https://odinlascience.fr`                                  |

### Email (SMTP) — not yet configured

| Secret          | Description                    |
| --------------- | ------------------------------ |
| `MAIL_USERNAME` | SMTP user                      |
| `MAIL_PASSWORD` | SMTP password                  |
| `MAIL_ENABLED`  | Enable emails (`true`/`false`) |

> As long as `MAIL_ENABLED=false`, emails (verification, password reset) are disabled. The application works normally without them.

### OAuth2 — not yet configured

| Secret                 | Description                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `GOOGLE_CLIENT_ID`     | Google OAuth2 client ID                                                              |
| `GOOGLE_CLIENT_SECRET` | Google OAuth2 client secret                                                          |
| `GOOGLE_REDIRECT_URI`  | Google callback URI (`https://api.odinlascience.fr/api/auth/oauth2/google/callback`) |
| `CAS_SERVICE_URL`      | CAS callback URL (university)                                                        |

> Google OAuth and CAS are not yet configured. The application starts without them; the corresponding login buttons will not work.

### GlitchTip (error tracking)

| Secret                 | Description                                      |
| ---------------------- | ------------------------------------------------ |
| `GLITCHTIP_SECRET_KEY` | GlitchTip secret key (`openssl rand -base64 32`) |
| `SENTRY_DSN`           | GlitchTip project DSN (backend)                  |
| `VITE_SENTRY_DSN`      | Same DSN (frontend, injected at build time)      |

---

## Database

The schema is managed by **Prisma Migrate**:

- `pnpm prisma migrate deploy` : applies migrations in prod
- `pnpm prisma db seed` : inserts admin accounts (first deployment)

In dev, `pnpm prisma migrate dev` applies and generates migrations.

### Backups

Daily backup at 3:00 AM (cron): compressed PostgreSQL dump (prod + staging), 30-day retention.

```bash
# Manual backup
/opt/ols/scripts/backup.sh

# Restore a backup
gunzip < /opt/ols/backups/ols_XXXXXXXX_XXXXXX.sql.gz | docker exec -i ols-postgres psql -U ols_app ols
```

**Cron** (add with `crontab -e` on the server):

```
0 3 * * * /opt/ols/scripts/backup.sh
```

Files are stored in `/opt/ols/backups/`.

---

## Security

- **Firewall (UFW)** : only ports 22 (SSH), 80 (HTTP), 443 (HTTPS) are open
- **SSH** : key-only connection, root login disabled, password auth disabled
- **Swagger / API docs** : disabled in production (accessible in dev only)
- **Redis** : password-protected in prod and dev
- **JWT tokens** : 15-min access, 7-day refresh in prod
- **Rate limiting** : 60 req/min general, 5 req/min auth in prod
- **Security headers** : HSTS, CSP, X-Frame-Options, Referrer-Policy
- **Renovate** : automated dependency-update PRs (npm, Docker, Forgejo Actions) per AgDR-0110
- **Resource limits** : containers limited in memory and CPU (see docker-compose.yml)

---

## Monitoring & Error tracking

**GlitchTip** self-hosted (Sentry SDK-compatible): <https://glitchtip.odinlascience.fr>

- **Frontend** : `@sentry/react` in `main.tsx`, hooked into the logger (warn + error → GlitchTip)
- **Backend** : `@sentry/nestjs` captures all exceptions automatically
- **Environments** : dev and prod both send events, filtered by `environment` tag
- **Redis** : GlitchTip uses its own dedicated Redis (`glitchtip-redis`, password-protected via `GLITCHTIP_REDIS_PASSWORD`, internal to the Docker network)
- **Uptime** : GlitchTip monitors prod (1 min), staging (5 min), GlitchTip (5 min). Alerts if down.

### GlitchTip commands

```bash
# Logs
docker logs ols-glitchtip -f --tail 50

# Create a superuser
docker compose exec glitchtip python manage.py createsuperuser --noinput --email admin@example.com

# Re-run migrations (after an update)
docker compose exec glitchtip python manage.py migrate
```

---

## Infra monitoring (Prometheus + Grafana + Loki + Tempo)

**Grafana** : <https://grafana.odinlascience.fr> | **Prometheus** : port 9090 (internal)

- **Prometheus** (metrics, AgDR-0123) : scrapes every 30s, 30-day / 2 GB max retention
- **Loki** (logs, AgDR-0125) : `monitoring/loki/loki.yml`, 30-day retention, on `monitoring_net`
- **Tempo** (traces, AgDR-0127) : `monitoring/tempo/tempo.yml`, OTLP receivers (4317 grpc / 4318 http), 7-day retention
- **Exporters** :
  - `node-exporter` — CPU, RAM, disk, network
  - `cadvisor` — Docker container metrics
  - `postgres-exporter` — connections, queries, locks
  - `redis-exporter` — memory, commands, clients
  - NestJS `/api/v1/metrics` — HTTP metrics, cache
- **Grafana port** : 3100 (Caddy reverse proxy → `grafana.odinlascience.fr`); datasources auto-provisioned (Prometheus default + Loki + Tempo with trace→logs/metrics correlation)
- **Deployment conformance** : `pnpm fitness:check` (Layer 2) + the `deploy-conformance` workflow (Layer 3, daily) verify these engines are actually deployed (AgDR-0156 §4)

---

## Backups

Daily backup at 3:00 AM (cron) with 30-day rotation.

- **Script** : `/opt/ols/scripts/backup.sh`
- **Directory** : `/opt/ols/backups/`
- **Databases** : every non-template database on the prod postgres (`ols`, plus `forgejo`, `glitchtip`, `litellm`, `metabase`, `pact_broker`, `unleash`). Staging is an isolated `ols-staging` compose project with its own postgres, backed up separately.
- **Format** : `pg_dump | gzip` → `ols_YYYYMMDD_HHMMSS.sql.gz`
