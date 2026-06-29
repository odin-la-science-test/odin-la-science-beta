---
title: 'Admin & background processes'
description: 'Migrations, one-off tasks, queues and schedulers in prod, per AgDR-0071.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0071']
---

# Admin & background processes

Per AgDR-0071: schema migrations and one-off admin tasks run via the Prisma CLI /
a NestJS standalone context; recurring work runs on BullMQ.

## Migrations (deploy)

- Prod applies committed migrations with `prisma migrate deploy` (non-interactive,
  refuses on checksum drift).
- Run through the API image, e.g.
  `docker compose run --rm backend pnpm --filter @ols/api exec prisma migrate deploy`.
  `[verify]` Confirm the exact prod migrate step in the deploy workflow / Makefile.

## Queues & schedulers

- **BullMQ** (Redis-backed) drives async work — e.g. the email queue
  (`apps/api/src/email/`: `email-queue.service.ts` + `email.processor.ts`).
- **Schedulers** (`apps/api/src/auth/schedulers/`): `session-cleanup` + `token-cleanup`
  run on a cron cadence.

## One-off tasks

Run as a NestJS standalone context (`NestFactory.createApplicationContext`) or
`docker compose run --rm backend <cmd>`.
