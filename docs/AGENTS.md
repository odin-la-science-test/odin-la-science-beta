---
title: 'OLS Documentation — AGENTS.md'
description: 'Agent-config entrypoint for the OLS documentation tree (inherits root AGENTS.md).'
last_updated: '2026-06-04'
audience: 'developer'
status: 'published'
agdr_refs: ['AgDR-0144', 'AgDR-0191']
---

# OLS Documentation — AGENTS.md

Inherits the root [AGENTS.md](../AGENTS.md).

Documentation tree, organized per [Diátaxis](https://diataxis.fr/): tutorials, how-to,
reference, explanation. (The `agdr/` subtree is the vendored paved-road AgDR mirror —
immutable here, edited upstream in sensa-paved-road; do not reformat it.)

## Contents

| Document                       | Type                                                               |
| ------------------------------ | ------------------------------------------------------------------ |
| [tutorials/](tutorials/)       | Tutorial: step-by-step (e.g. module creation)                      |
| [how-to/](how-to/)             | How-to: task guides (e.g. report a bug via Issues)                 |
| [reference/](reference/)       | Reference: modules, inter-module contracts, platform catalog       |
| [explanation/](explanation/)   | Explanation: design system, M3 colors, positioning, roadmap        |
| [conformite/](conformite/)     | Certifications, GDPR, legal, security                              |
| [architecture/](architecture/) | Architecture notes                                                 |
| [sre/](sre/)                   | SRE: SLOs, runbooks                                                |
| [agdr/](agdr/)                 | Vendored paved-road AgDR mirror (immutable — see sensa-paved-road) |

## Rules

- Mandatory rules stay in each technical package's `CONVENTIONS.md`; this tree holds
  tutorials, how-to, reference, explanation — never mandatory rules.
- When code changes, update the affected docs **in the same commit**.
