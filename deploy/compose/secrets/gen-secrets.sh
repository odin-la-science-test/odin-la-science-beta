#!/usr/bin/env bash
# ─── #666 / AgDR-0105 — generate Docker Compose container-secret files ──────────
#
# Materialises the `secrets:` file-mounts declared in ../docker-compose.yml from an
# environment file (default /opt/ols/.env) into THIS directory (= ./secrets/ next to
# the compose file = /opt/ols/secrets/ on the server). Run it on the server BEFORE
# the first `docker compose up` that references these secrets (the coordinated
# cutover — see ./README.md). Idempotent: safe to re-run after a rotation (#665).
#
# The generated files are NEVER committed (./.gitignore) — they are plaintext
# secrets, kept 0600 root-only.
#
# NEWLINE DISCIPLINE (load-bearing): files are written with `printf %s` — NO trailing
# newline. GlitchTip's django-environ FileAwareEnv does *not* strip the file content,
# so a trailing "\n" would corrupt the DATABASE_URL / REDIS_URL. Postgres ($(< file)),
# Grafana / postgres_exporter (whitespace-trimmed) and the valkey `cat` wrapper all
# tolerate the no-newline form, so it is correct for every consumer.
set -euo pipefail

ENV_FILE="${ENV_FILE:-/opt/ols/.env}"
OUT_DIR="$(cd "$(dirname "$0")" && pwd)"

[ -f "$ENV_FILE" ] || { echo "ERROR: env file not found: $ENV_FILE" >&2; exit 1; }

# Read a value from the docker env-file WITHOUT sourcing it (values may contain
# spaces / shell metacharacters that `. file` would mis-evaluate). Takes the literal
# text after the first '=' on the first matching KEY= line — matching how Docker
# Compose itself interpolates ${KEY}.
getval() { sed -n "s/^$1=//p" "$ENV_FILE" | head -1; }

POSTGRES_USER="$(getval POSTGRES_USER)";          POSTGRES_USER="${POSTGRES_USER:-postgres}"
POSTGRES_DB="$(getval POSTGRES_DB)";              POSTGRES_DB="${POSTGRES_DB:-ols}"
POSTGRES_PASSWORD="$(getval POSTGRES_PASSWORD)"
REDIS_PASSWORD="$(getval REDIS_PASSWORD)"
GLITCHTIP_REDIS_PASSWORD="$(getval GLITCHTIP_REDIS_PASSWORD)"
GLITCHTIP_SECRET_KEY="$(getval GLITCHTIP_SECRET_KEY)"
GRAFANA_ADMIN_PASSWORD="$(getval GRAFANA_ADMIN_PASSWORD)"

require() { [ -n "${!1}" ] || { echo "ERROR: required var missing/empty in $ENV_FILE: $1" >&2; exit 1; }; }
require POSTGRES_PASSWORD
require REDIS_PASSWORD
require GLITCHTIP_REDIS_PASSWORD
require GLITCHTIP_SECRET_KEY
require GRAFANA_ADMIN_PASSWORD

# 0644, NOT 0600: non-root container app users (glitchtip/grafana/forgejo run as
# their own uid, not root) must be able to read the bind-mounted /run/secrets/<name>.
# Host exposure stays contained because the parent dir is 0700 (debian-only), so only
# root/debian can traverse into it on the host — the value never enters `docker inspect`.
write() { printf '%s' "$2" > "$OUT_DIR/$1"; chmod 644 "$OUT_DIR/$1"; echo "  wrote secrets/$1 ($(wc -c < "$OUT_DIR/$1") bytes)"; }

echo "Generating container secrets from $ENV_FILE into $OUT_DIR ..."
# Raw single-value secrets:
write postgres_password        "$POSTGRES_PASSWORD"
write redis_password           "$REDIS_PASSWORD"
write glitchtip_redis_password "$GLITCHTIP_REDIS_PASSWORD"
write glitchtip_secret_key     "$GLITCHTIP_SECRET_KEY"
write grafana_admin_password   "$GRAFANA_ADMIN_PASSWORD"
# Whole-URL secrets (GlitchTip reads the entire connection URL from the file):
write glitchtip_database_url   "postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/glitchtip"
write glitchtip_redis_url      "redis://:${GLITCHTIP_REDIS_PASSWORD}@glitchtip-redis:6379/0"

echo "Done — 7 secret files (0600) in $OUT_DIR."
echo "Validate before bringing services up:  docker compose config -q"
