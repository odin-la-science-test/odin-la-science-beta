---
title: 'OLS Documentation — Conventions'
description: 'Authoring conventions for the OLS documentation tree.'
last_updated: '2026-06-04'
audience: 'developer'
status: 'published'
agdr_refs: ['AgDR-0144']
---

# OLS Documentation — Conventions

Single source of the mandatory conventions for this documentation tree.
Inherits from the [root CLAUDE.md](../CLAUDE.md).

---

## Diataxis structure (mandatory)

Each document belongs to exactly one type:

| Folder         | Type        | Contains                                          | Does NOT contain     |
| -------------- | ----------- | ------------------------------------------------- | -------------------- |
| `tutorials/`   | Tutorial    | Step-by-step learning, outcome-oriented guide     | Rules, reference     |
| `how-to/`      | How-to      | Task-oriented guide ("how to do X")               | Theory, rules        |
| `reference/`   | Reference   | Facts, tables, specs, catalogue — no explanations | Tutorials, rationale |
| `explanation/` | Explanation | Why / rationale / design decisions                | Rules, commands      |
| `conformite/`  | Compliance  | Certifications, GDPR, legal, security             | Anything else        |

Source: [Diataxis](https://diataxis.fr/)

---

## Mandatory rules

- **No code rules** in this tree — mandatory code rules stay in the technical apps' `CONVENTIONS.md` (`apps/api`, `apps/web`). This file holds documentation conventions only.
- **No commands** in this tree — commands stay in the `README.md` files
- **Single source**: each piece of information lives in exactly one document. No copying between files
- **Synchronization**: when code changes, update the affected docs in the same commit
- **Language**: **English** for all internal documentation (AgDR-0002). Documented exceptions: consumer-facing legal documents in `conformite/` are **French-authoritative** (Loi Toubon, per AgDR-0198); customer-facing product docs are localized via the external documentation site (AgDR-0145)

---

## File naming

```text
kebab-case.md
e.g. module-creation-guide.md, error-budget-policy.md
```
