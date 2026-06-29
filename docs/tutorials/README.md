---
title: 'Tutorials'
description: 'Learning-oriented documentation index (Diataxis tutorials quadrant), per AgDR-0144.'
last_updated: '2026-05-29'
audience: 'developer'
status: 'published'
agdr_refs: ['AgDR-0144']
---

# Tutorials — learning-oriented documentation (Diataxis)

Per [AgDR-0144](../../docs/agdr/AgDR-0144-diataxis-as-documentation-structure-framework.md), this directory holds **learning-oriented** documentation for new contributors and operators.

## What goes here

A tutorial is a **lesson** that takes a beginner through a meaningful journey end-to-end. The reader follows your steps and learns by doing.

Good tutorials:

- Have a clear **starting state** (e.g., "fresh clone of the repo, `pnpm install` done") and a clear **end state** (e.g., "a running local feature you built").
- Are linear, opinionated, and don't expose choices the learner shouldn't have to make yet.
- Work — every command, every step verified on a clean environment.

Examples:

- `onboarding-first-feature.md` — "build your first end-to-end feature in this repo"
- `local-dev-setup.md` — "from `git clone` to a running local stack with seed data"

## What does NOT go here

- **Task-oriented procedures** for someone who already knows the codebase → `docs/how-to/`
- **API/CLI/config tables** → `docs/reference/`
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
