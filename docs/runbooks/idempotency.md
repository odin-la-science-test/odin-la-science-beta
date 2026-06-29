---
title: 'Idempotency keys'
description: 'Idempotency-Key replay on side-effecting POSTs, per AgDR-0078.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0078']
---

# Idempotency keys

Side-effecting POSTs can opt into idempotency (AgDR-0078) via the `@Idempotent()`
decorator (`apps/api/src/modules/idempotency/`). When a client repeats the same
`Idempotency-Key` header within the TTL (default 24h), the **stored response is
replayed** instead of re-executing the handler. Postgres-backed store, scoped per user.

## When to apply

- Payment / irreversible-creation / outbound-communication endpoints.
- **Never** on natively-idempotent `GET`/`PUT`/`DELETE`.

## Operating

- Clients send a unique `Idempotency-Key` header per logical operation; retries reuse the same key.
- TTL is per-endpoint (`@Idempotent({ ttlSeconds })`, default `86400`).
- The key + captured response live in Postgres; expired keys are cleaned up by a
  scheduler (see [admin-processes.md](admin-processes.md)).
