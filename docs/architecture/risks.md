---
title: 'Risks & technical debt'
description: 'Living architecture-risk register (arc42 §11), per AgDR-0147.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs: ['AgDR-0147']
---

# Risks & technical debt

Living register of architectural risks and known technical debt (arc42 §11, per
AgDR-0147). The paved road ships this as an **empty checklist** — fill it per
project and review it each time a container boundary changes.

| Risk / debt                                                                             | Likelihood | Impact | Mitigation                                                                                                                                                                    | Owner          |
| --------------------------------------------------------------------------------------- | ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| **Single-server SPOF** — production runs as Docker Compose on one OVH VPS (`/opt/ols/`) | Medium     | High   | wal-g PITR + restic backups; DR restore runbook ([`../how-to/dr-wal-restore.md`](../how-to/dr-wal-restore.md)); `deploy/k3s` + `deploy/tofu` as the multi-node evolution path | Ops            |
| **Tenant/data isolation bypass** — a query path skipping row-level security             | Low        | High   | CASL + Postgres RLS (AgDR-0135); deny-by-default; tests                                                                                                                       | Backend        |
| **BacDive commercial licence not cleared before GA** (AgDR-LOCAL-0002)                  | Medium     | High   | Tracked as an open legal item; bacteriology Atlas gated on the licence before GA                                                                                              | PO / Legal     |
| **Secret leakage**                                                                      | Low        | High   | OVHcloud Secret Manager + `.env` (AgDR-0105); gitleaks pre-commit + CI (AgDR-0013); never-inline rule                                                                         | Ops / Security |
| **Unverified backup restore** — backups exist but DR drill cadence must be exercised    | Medium     | High   | Tier-4 DR runbook + restore drill; verify quarterly                                                                                                                           | Ops            |
| **LLM cost runaway** via the LiteLLM proxy → Anthropic/OpenRouter                       | Medium     | Medium | Budget caps + per-key limits (AgDR-0164/0174)                                                                                                                                 | Ops            |
