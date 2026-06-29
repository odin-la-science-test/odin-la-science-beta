---
title: 'Stripe payments (placeholder)'
description: 'Payment-stack runbook placeholder — Stripe not yet implemented, per AgDR-0097.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0097']
---

# Stripe payments (placeholder)

The payment stack (Stripe + Stripe Tax + Stripe Billing, AgDR-0097) is **not yet
implemented** in `apps/api` — Stripe is currently only referenced by error codes and
the idempotency module. This runbook is a placeholder.

`[PO]` Complete this when the Stripe integration lands: webhook handling +
signature verification, idempotency on payment POSTs (see
[idempotency.md](idempotency.md)), Stripe keys via OVH Secret Manager, refund /
dispute handling, and the tax / billing configuration.
