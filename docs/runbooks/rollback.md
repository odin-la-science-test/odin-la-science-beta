---
title: 'Production rollback'
description: 'Roll the API/web back to a previous image by re-pinning its git-SHA tag, per AgDR-0109.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0109', 'AgDR-0107']
---

# Production rollback

Production is single-server Docker Compose at `/opt/ols/`. The API and web images
are pulled from the Forgejo registry, pinned by a tag in `/opt/ols/.env`:

```sh
BACKEND_IMAGE_TAG=<git-sha>
FRONTEND_IMAGE_TAG=<git-sha>
```

The compose file references `forgejo.odinlascience.fr/odin-la-science/ols-backend:${BACKEND_IMAGE_TAG:-latest}`.
CI tags every build `:latest` **and** `:<git-sha>` (AgDR-0107), so a rollback is
re-pinning a prior SHA and redeploying — **no rebuild needed**.

## Roll back the backend (or frontend)

1. Pick the last-good commit SHA (Forgejo registry tag list, or `git log` on `main`).
2. On the server, edit `/opt/ols/.env`: set `BACKEND_IMAGE_TAG=<prior-sha>` (and/or `FRONTEND_IMAGE_TAG`).
3. `cd /opt/ols && docker compose pull backend && docker compose up -d backend`.
4. Verify the API's `/health/ready` returns 200 (see [health-checks.md](health-checks.md)) and watch `docker compose logs -f backend`.
5. Once a forward fix ships, drop the pin (back to `:latest`) on the next deploy.

## Caveats

- **Schema migrations do not auto-revert.** If the bad release ran a Prisma migration,
  a code-only rollback may be incompatible — follow the expand/contract discipline, and
  if data is affected use the DB restore runbook ([../how-to/dr-wal-restore.md](../how-to/dr-wal-restore.md)).
- Rollback is the fast mitigation; still open an incident and forward-fix.
