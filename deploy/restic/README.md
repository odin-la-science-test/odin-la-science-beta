# OLS host-level backup — restic (AgDR-0089)

Implements [AgDR-0089](../../docs/agdr/AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)
(restic + offsite object storage, 3-2-1-1-0) for OLS's single-VPS, docker-volume layout.

This covers **everything outside Postgres** (which is owned by the `postgres-backup`
container + WAL-G per AgDR-0087/0088): all docker volumes (Forgejo, SeaweedFS uploads,
Grafana, …), Caddy host config, and `/opt/ols`
(compose + scripts + `.env`). Before this, only Postgres was backed up.

## Files

| File                                        | Role                                                                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `ols-restic-backup.sh`                      | The OLS backup runner (repo-agnostic; repo + creds from env).                                                             |
| `exclude.list`                              | What to skip (regenerable bulk, backups-of-backups, the repo itself).                                                     |
| `restic-local.env.example`                  | LOCAL leg config (active).                                                                                                |
| `restic-offsite.env.example`                | OFFSITE leg config (prepared; activated at beta).                                                                         |
| `../systemd/restic-backup@.{service,timer}` | Templated scheduler; instances `@local` / `@offsite`.                                                                     |
| `backup.sh`                                 | Paved-road reference template (kept byte-identical to the AgDR; not run directly — see header of `ols-restic-backup.sh`). |

## Two legs, one switch

- **Local leg (active):** repo on the VPS filesystem (`/opt/ols/restic-repo`) — fast,
  encrypted, deduplicated. It is the _local working copy_, **not** the offsite copy
  (same VPS = same single point of failure).
- **Offsite leg (prepared, inactive):** an OVH Object Storage (S3) bucket in a
  different DC — the immutable offsite copy that actually survives losing the VPS.
  Inert until provisioned at beta; see `restic-offsite.env.example` for the exact
  activation steps. Same key + same exclude list as the local leg.

## Deploy (local leg)

```bash
# 1. restic binary
sudo apt-get update && sudo apt-get install -y restic   # or drop a static binary

# 2. config dir + repo password (KEEP A COPY OFF THE VPS — see escrow note below)
sudo install -d -m 0700 /etc/ols
sudo sh -c 'umask 077; head -c 32 /dev/urandom | base64 > /etc/ols/restic-password'
sudo chmod 0600 /etc/ols/restic-password

# 3. install runner + exclude list + env-files
sudo install -m 0755 ols-restic-backup.sh /opt/ols/scripts/ols-restic-backup.sh
sudo install -d /opt/ols/restic && sudo install -m 0644 exclude.list /opt/ols/restic/exclude.list
sudo install -m 0600 restic-local.env.example /etc/ols/restic-local.env   # edit if needed

# 4. systemd units + enable the local timer
sudo install -m 0644 ../systemd/restic-backup@.service /etc/systemd/system/
sudo install -m 0644 ../systemd/restic-backup@.timer   /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now restic-backup@local.timer

# 5. first backup now + verify
sudo systemctl start restic-backup@local.service
set -a; . /etc/ols/restic-local.env; set +a
restic snapshots
```

## Activate offsite (at beta launch)

See the header of `restic-offsite.env.example`. In short: provision the OVH bucket,
fill `/etc/ols/restic-offsite.env`, escrow the key off-box, then
`systemctl enable --now restic-backup@offsite.timer`.

## Monitoring (AgDR-0089)

On success the runner writes a Prometheus node-exporter textfile metric
(`restic_backup_last_success_timestamp_seconds`, `restic_backup_repo_size_bytes`)
to `$RESTIC_TEXTFILE_DIR` (default `/var/lib/node_exporter/textfile_collector`).
The `ResticBackupStale` alert (`deploy/compose/monitoring/alerts/backup.yml`) fires
if no successful backup is recorded for > 25 h.

**Activated on prod 2026-05-21.** node-exporter already mounts the host root at
`/rootfs:ro`, so the textfile dir is visible without an extra volume — activation
is a single flag on the node-exporter service (in `deploy/compose/docker-compose.yml`):

```yaml
- --collector.textfile.directory=/rootfs/var/lib/node_exporter/textfile_collector
```

Then `sudo install -d -m 0755 /var/lib/node_exporter/textfile_collector` and
`docker compose -f /opt/ols/docker-compose.yml up -d node-exporter`. Verify with
`restic_backup_last_success_timestamp_seconds` in Prometheus.

## Restore / DR drill

```bash
set -a; . /etc/ols/restic-local.env; set +a
restic snapshots
restic restore latest --target /tmp/restore-drill --include /etc/caddy   # scoped drill
```

> **Key escrow (mandatory before offsite):** the restic password is the only way to
> read the backups. Keep it in a vault that is **not only on this VPS** + a printed
> paper copy. Losing it = unrecoverable backups.
