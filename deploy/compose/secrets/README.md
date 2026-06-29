# Container secrets — Docker Compose `secrets:` file-mounts (#666 / AgDR-0105)

`docker-compose.yml` injects off-the-shelf container secrets as **file-mounts** read
only at `/run/secrets/<name>`, instead of plain `environment:` vars. Plain env leaks
via `docker inspect` and `/proc/<pid>/environ` — the exposure [AgDR-0105] §Consequences
calls out and that the #636 `printenv` incident demonstrated. This closes that drift.

The source files live in **this directory** (`./secrets/` next to the compose file =
`/opt/ols/secrets/` on the server), are `0644` files inside a `0700` dir (only
root/debian can reach them on the host, but non-root container users can read the
bind-mount), and are **never committed**
(`.gitignore` + gitleaks, AgDR-0013). They are generated from `/opt/ols/.env` by
[`gen-secrets.sh`](gen-secrets.sh).

## What is file-mounted (this change)

| Service                             | Secret(s)                                                               | Mechanism (vendor-grounded)                                                                                                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `postgres`                          | `postgres_password`                                                     | `POSTGRES_PASSWORD_FILE` (official entrypoint `*_FILE`)                                                                                                                     |
| `redis`, `glitchtip-redis` (Valkey) | `redis_password`, `glitchtip_redis_password`                            | `--requirepass "$(cat …)"` command wrapper — Valkey has no native `*_FILE`; the value is scrubbed from `argv`, so it never reaches `docker inspect` / `/proc/<pid>/cmdline` |
| `glitchtip`, `glitchtip-worker`     | `glitchtip_database_url`, `glitchtip_redis_url`, `glitchtip_secret_key` | `DATABASE_URL_FILE` / `REDIS_URL_FILE` / `SECRET_KEY_FILE` (django-environ `FileAwareEnv`; whole URL in the file, **no trailing newline**)                                  |
| `forgejo`                           | `postgres_password`                                                     | `FORGEJO__database__PASSWD__FILE` (environment-to-ini `__FILE` suffix)                                                                                                      |
| `grafana`                           | `grafana_admin_password`                                                | `GF_SECURITY_ADMIN_PASSWORD__FILE` (Grafana `__FILE` env suffix)                                                                                                            |
| `postgres-exporter`                 | `postgres_password`                                                     | split DSN + `DATA_SOURCE_PASS_FILE`                                                                                                                                         |

## Accepted limitations (stay env-injected — NOT a regression)

These off-the-shelf images have **no** `/run/secrets` file-mount mechanism, so their
secrets keep flowing through `environment:`, materialised by **OVH Secret Manager**
(AgDR-0105 service-container layer) — the value is not in committed YAML, just not a
`/run/secrets` file:

- **`backend`** `DATABASE_URL` / `REDIS_PASSWORD` / `MINIO_*` — fetched at boot from
  OVH SM before zod validation (AgDR-0105/0069); the compose env is the fallback. The
  "assemble `DATABASE_URL` from a file" stretch goal in #666 stays deferred.
- **`redis-exporter`** — `oliver006/redis_exporter` reads `REDIS_PASSWORD` env only.
- **`postgres-backup`, `wal-g-basebackup`** — WAL-G / AWS SDK have no single-value
  `*_FILE` for the S3 keys (only `~/.aws/credentials`). **Coordinate with #403** (the
  per-service SeaweedFS credential split).
- **`litellm`, `pact-broker`** (split overlays) — no documented `_FILE` mechanism.

`seaweedfs` is already file-based (`s3.json`); nothing to migrate.

## Cutover (coordinated — touches the prod data layer)

The compose change does **not** deploy on its own (`deploy/compose/**` is outside the
api-deploy path filter), so merging is inert until the next deploy `scp`s the new
compose to the server. The cutover is therefore explicit and ordered:

1. **Stage the secret files first** (non-destructive), on the server:

   ```sh
   scp deploy/compose/secrets/gen-secrets.sh debian@<host>:/opt/ols/secrets/
   ssh debian@<host> 'cd /opt/ols/secrets && ENV_FILE=/opt/ols/.env bash gen-secrets.sh'
   ```

2. **Validate** the new compose resolves on the server: `docker compose config -q`.
3. **Rehearse on staging** (isolated `-p ols-staging` project) and verify each service
   authenticates, before prod.
4. **Cut over prod** (`docker compose up -d postgres redis glitchtip glitchtip-redis
glitchtip-worker grafana forgejo postgres-exporter`) — a **service restart**, so it
   is **PO-gated** per `AGENTS.local.md`. Verify auth on each.
5. **Merge** this PR so the committed compose matches prod reality.

Rotation of the secret **values** (re-key, then re-run `gen-secrets.sh`) is tracked
separately in **#665** (deferred to pre-beta) and must land _after_ this hardening.
