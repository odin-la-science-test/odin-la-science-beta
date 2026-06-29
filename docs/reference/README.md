---
title: 'Reference'
description: 'Information-oriented documentation index (Diataxis reference quadrant), per AgDR-0144.'
last_updated: '2026-05-29'
audience: 'developer'
status: 'published'
agdr_refs: ['AgDR-0144', 'AgDR-0147']
---

# Reference — information-oriented documentation (Diataxis)

Per [AgDR-0144](../../docs/agdr/AgDR-0144-diataxis-as-documentation-structure-framework.md), this directory holds **information-oriented** documentation: tables, lists, parameter dictionaries, and auto-generated specifications.

## What goes here

Reference docs are **dictionaries**. The reader is looking up a specific fact; the doc gives the fact and nothing else. Reference is sparse, dense, and authoritative.

Subdirectories used by the paved road:

- `api/` — auto-generated from OpenAPI via `redocly cli build-docs openapi.yaml` in CI. Do not hand-edit.
- `architecture/` — C4 diagrams + structure tables (see [AgDR-0147](../../docs/agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)).

Other examples:

- `cli.md` — CLI flag reference (auto-generated where possible)
- `env-vars.md` — env-var dictionary (`NAME` / `purpose` / `default` / `required-in`)
- `error-codes.md` — error-code registry (mapped from `apps/api/src/common/errors/error-codes.ts`)

## What does NOT go here

- **Learning journeys** → `docs/tutorials/`
- **Procedural guides** → `docs/how-to/`
- **Why-it-is-this-way** → `docs/explanation/`

## Frontmatter convention (per AgDR-0144)

```yaml
---
title: '...'
description: '...'
last_updated: 'YYYY-MM-DD'
audience: 'developer | operator | architect'
status: 'draft | review | published'
agdr_refs: []
---
```

CI enforces presence + `last_updated` <12 months staleness.
