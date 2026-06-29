---
title: 'OLS Sources of Truth Manifest (Tier 3 & 4)'
description: 'OLS-specific authoritative sources to consult during an audit.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs: ['AgDR-0144']
---

# OLS Sources of Truth Manifest (Tier 3 & 4)

**Usage**: OLS-specific sources to read during any audit. Tier 1 & 2 are in `ols-recommendations.json → applicable_sources`.

---

## Tier 3 — Project conventions

| Repo     | File                                            | Content                                        |
| -------- | ----------------------------------------------- | ---------------------------------------------- |
| apps/api | [CONVENTIONS.md](../../apps/api/CONVENTIONS.md) | NestJS, Prisma, TypeScript backend conventions |
| apps/web | [CONVENTIONS.md](../../apps/web/CONVENTIONS.md) | React, Vite, Tailwind, component conventions   |
| docs     | [CONVENTIONS.md](../CONVENTIONS.md)             | Documentation conventions (Diataxis)           |
| deploy   | [CONVENTIONS.md](../../deploy/CONVENTIONS.md)   | Docker Compose, Caddy, deployment conventions  |

---

## Tier 4 — Architecture decisions

| File                                                                                  | Content                                  | Audit relevance                     |
| ------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------- |
| [reference/modules.md](modules.md)                                                    | Inter-module schema, interface contracts | Modular architecture, coupling      |
| [reference/platform-catalog.md](platform-catalog.md)                                  | Feature and resource catalog             | Functional scope                    |
| [explanation/design-direction.md](../explanation/design-direction.md)                 | Design direction, design system, tokens  | UI/UX, visual consistency           |
| [explanation/avantages-concurrentiels.md](../explanation/avantages-concurrentiels.md) | Positioning, product differentiators     | Feature priorities                  |
| [apps/api/prisma/schema.prisma](../../apps/api/prisma/schema.prisma)                  | Database schema, relations, types        | Data model, GDPR                    |
| [apps/api/docs/openapi.json](../../apps/api/docs/openapi.json)                        | REST API specification                   | API contracts, endpoint security    |
| [CLAUDE.md](../../CLAUDE.md)                                                          | AI agent constraints, MANDATORY gates    | Process, CI/CD, deployment security |

---

## Maintenance

Update when: new repo, new CONVENTIONS.md, major new ADR, stack change.
