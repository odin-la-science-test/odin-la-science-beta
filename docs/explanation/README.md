---
title: 'Explanation'
description: 'Understanding-oriented documentation index (Diataxis explanation quadrant), per AgDR-0144.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs: ['AgDR-0144']
---

# Explanation — understanding-oriented documentation (Diataxis)

Per [AgDR-0144](../../docs/agdr/AgDR-0144-diataxis-as-documentation-structure-framework.md), this directory holds **understanding-oriented** documentation: architectural rationale, conceptual discussion, why-it-is-this-way.

## What goes here

Explanation docs are **essays**. The reader wants context, alternatives considered, trade-offs, and the why. Explanation is discursive, contains background, and connects ideas.

Examples:

- `auth-model.md` — "why we picked Argon2id + session-policy + MFA-TOTP (the auth model rationale)"
- `tenant-isolation.md` — "how we isolate tenants at the DB level and why we chose RLS over schema-per-tenant"
- `agent-stack.md` — "how the AI agent stack is wired (opencode → LiteLLM → Anthropic+OR) and what each layer buys us"

## Boundary with AgDR

**AgDRs are decision records** — immutable, single-decision, with options-considered + Y-statement. **Explanation docs are rationale essays** — discursive, may cover multiple AgDRs at once, evolves over time.

Use AgDR when the decision is canonical and needs to be locked. Use explanation when the _understanding_ needs to be conveyed.

## What does NOT go here

- **Single canonical decisions** → `docs/agdr/`
- **Step-by-step procedures** → `docs/how-to/` or `docs/tutorials/`
- **API/CLI/config tables** → `docs/reference/`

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
