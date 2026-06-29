#!/bin/bash
# Create the co-located service databases listed in POSTGRES_MULTIPLE_DATABASES
# (comma-separated), each owned by POSTGRES_USER. Runs once, on a FRESH data
# directory, via the official postgres image's /docker-entrypoint-initdb.d hook.
#
# Why: the shared postgres instance hosts several service databases beyond the
# app DB (forgejo, glitchtip, metabase). The image only auto-creates
# POSTGRES_DB. Without this, recreating postgres_data orphans those DBs (the
# 2026-05-29 incident). This makes a volume recreate self-healing.
#
# Pattern: github.com/mrts/docker-postgresql-multiple-databases
set -euo pipefail

if [ -n "${POSTGRES_MULTIPLE_DATABASES:-}" ]; then
  for db in $(echo "${POSTGRES_MULTIPLE_DATABASES}" | tr ',' ' '); do
    db="${db// /}"
    [ -z "${db}" ] && continue
    echo "  init-multiple-databases: creating database '${db}' (owner ${POSTGRES_USER})"
    psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname "${POSTGRES_DB}" \
      -c "CREATE DATABASE \"${db}\" OWNER \"${POSTGRES_USER}\";"
  done
fi
