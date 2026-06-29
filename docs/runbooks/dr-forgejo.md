---
title: 'Forgejo disaster recovery'
description: 'Back up and restore the self-hosted Forgejo (git, registry, CI), per AgDR-0012.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0012', 'AgDR-0087']
---

# Forgejo disaster recovery

Forgejo (git hosting + container registry + CI, AgDR-0012) runs on the OVH host
(`deploy/forgejo/compose.yml`). Its data — repositories, registry blobs, database,
config — is backed up with restic (`deploy/restic/ols-restic-backup.sh`,
`deploy/restic/backup.sh`), to a local repo and an offsite repo
(`restic-local.env` / `restic-offsite.env`).

## Backup

restic snapshots run on a schedule. Verify recent snapshots exist:

```sh
restic snapshots   # against the configured repo (see deploy/restic/*.env)
```

## Restore

1. Stop Forgejo: `docker compose -f deploy/forgejo/compose.yml stop` (or the
   forgejo service in the prod stack).
2. Restore the Forgejo data from a snapshot: `restic restore <snapshot> --target <forgejo-data-path>`.
3. Start Forgejo and verify: web UI loads, a `git clone` works, and a registry
   `docker pull` succeeds.

`[PO/ops]` Confirm the exact Forgejo data paths + restic repo coordinates against
`deploy/restic/` and the running compose **before** a real DR — and exercise a
restore drill periodically (pairs with the DB restore drill, see
[../how-to/dr-wal-restore.md](../how-to/dr-wal-restore.md)).
