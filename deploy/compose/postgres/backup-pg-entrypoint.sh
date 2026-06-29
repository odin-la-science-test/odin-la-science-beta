#!/bin/sh
# Cron jobs do NOT inherit the container environment — so the hourly logical backup ran
# with an empty POSTGRES_PASSWORD and died with `fe_sendauth: no password supplied`
# (the .pgpass line in postgres-backup.sh got a blank password). Fix: at container start,
# materialise the needed vars as crontab environment assignments (cron applies the
# `NAME=value` lines in a cron.d file to that file's jobs), then exec cron in the
# foreground. The cron.d file is root-only (0600) since it carries the DB + S3 secrets.
set -eu

CRON_FILE=/etc/cron.d/postgres-backup
{
  for v in POSTGRES_HOST POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DATABASE \
           S3_ENDPOINT S3_ACCESS_KEY_ID S3_SECRET_ACCESS_KEY S3_BUCKET S3_PREFIX; do
    eval "val=\${$v:-}"
    [ -n "$val" ] && printf '%s=%s\n' "$v" "$val"
  done
  echo '0 * * * * root /usr/local/bin/postgres-backup.sh >> /proc/1/fd/1 2>&1'
} > "$CRON_FILE"
chmod 0600 "$CRON_FILE"

exec cron -f
