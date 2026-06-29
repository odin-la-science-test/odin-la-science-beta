---
title: 'Configuration & secrets'
description: 'Env validation (zod, fail-fast) + secret sourcing, per AgDR-0069.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0069', 'AgDR-0105']
---

# Configuration & secrets

All environment variables are validated at startup with zod
(`apps/api/src/config/env.validation.ts`, AgDR-0069) — the app **fails fast** on a
missing or invalid required var. Typed retrieval is via `@nestjs/config`. Secrets
come from OVHcloud Secret Manager (AgDR-0105), injected as env (e.g.
`OVH_SECRET_MANAGER_*`); they are **never inlined**.

## Adding a config var

1. Add it to the zod schema in `env.validation.ts` (required → no default; optional → `.default()`).
2. Provide it in the environment (`/opt/ols/.env` for prod; secrets via OVH Secret Manager).
3. Boot re-validates; a missing required var stops startup with a clear error.

## Notes

- `z.coerce.boolean()` is avoided (`Boolean('false') === true`); booleans use an explicit transform.
- `.env*` files are agent-edit-denied (AgDR-0162); rotate secrets via OVH Secret Manager, not the repo.
