---
title: 'Architecture documentation'
description: 'C4-Model entry point for OLS architecture docs (C4 vocabulary + informal Mermaid), per AgDR-0147.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs: ['AgDR-0147', 'AgDR-0144']
---

# Architecture documentation

Canonical C4-Model entry point — AgDR-0147 (architecture documentation: C4
vocabulary, informal Mermaid diagrams, AgDRs as the decision record). This
folder uses the C4 vocabulary (System Context → Container → Component → Code)
but renders diagrams informally in Mermaid rather than via Structurizr.

## How this is organised

- `context.md` — one diagram showing the system, its users, and
  external dependencies (LiteLLM proxy fronting Anthropic API + OpenRouter,
  Stripe, Infomaniak SMTP, OVH).
- `containers.md` — Caddy / web (nginx) / api (NestJS) / db (Postgres) /
  valkey / forgejo / monitoring stack.
- `components/<container>.md` — per-container component diagram (only for
  containers that need it; the api one is the biggest — AuthModule,
  IdempotencyModule, BullMQ, CircuitBreaker, etc.).
- `decisions/` — symlink to `../agdr/` (the AgDR corpus IS the decision record).
- `runbooks/` — symlink to `../sre/calendar.md` (the SRE calendar IS the
  runbook record, auto-aggregated from AgDR `verification_runbook:` fragments).

## What goes where

| Question                                  | Where to look                            |
| ----------------------------------------- | ---------------------------------------- |
| Why did we pick this tool / library?      | `../agdr/AgDR-NNNN-<slug>.md`            |
| How do the containers talk to each other? | `containers.md`                          |
| What's inside the api container?          | `components/api.md`                      |
| What's the data flow for `<feature>`?     | `flows/<feature>.md` (created on demand) |
| What's the runtime ops cadence?           | `../sre/calendar.md` (auto-aggregated)   |

## Diagram conventions

Mermaid only. PlantUML/Structurizr/draw.io are intentionally rejected per
AgDR-0147 — Mermaid renders in Forgejo / GitHub / VS Code / IDE preview
without any toolchain, and the diff is plain text.

Use `C4Context`, `C4Container`, `C4Component` Mermaid syntax for the three
C4 levels; for everything else use plain `flowchart` / `sequenceDiagram`.

## Update cadence

Refresh on every architectural change that touches a container boundary
(adding a new service, splitting a module out, swapping a tool). For
intra-container refactors, AgDRs are sufficient; the diagrams stay coarse
on purpose.
