---
title: 'How-to guides'
description: 'Task-oriented documentation index (Diataxis how-to quadrant), per AgDR-0144.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0144']
---

# How-to guides — task-oriented documentation (Diataxis)

Per [AgDR-0144](../../docs/agdr/AgDR-0144-diataxis-as-documentation-structure-framework.md), this directory holds **task-oriented** documentation: short, specific procedures for someone who already knows the codebase.

## What goes here

A how-to is a **recipe** for solving a specific problem. The reader knows what they want; the guide tells them how.

Good how-tos:

- Address a single, well-defined problem (one verb in the title).
- Assume the reader is competent — don't re-explain fundamentals.
- Are dense, scannable, and copy-pasteable.

Examples:

- `add-new-tenant.md` — "how to add a new tenant to the multi-tenant DB"
- `rotate-a-secret.md` — "how to rotate a secret in OVH Secret Manager + redeploy"
- `mint-a-llm-virtual-key.md` — "how to mint a per-dev LiteLLM virtual key" (cross-refs `just llm-mint-key` from [AgDR-0174](../../docs/agdr/AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md))

## What does NOT go here

- **Learning journeys for new contributors** → `docs/tutorials/`
- **Auto-generated API/CLI/config reference** → `docs/reference/`
- **Architectural rationale / design discussion** → `docs/explanation/`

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
