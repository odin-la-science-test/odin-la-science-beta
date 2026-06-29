---
id: AgDR-0153
timestamp: 2026-05-08T13:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/backup-disaster-recovery-runbook-nist-sp-800-34-aws-well-architected.md
---

# Backup + Disaster Recovery runbook — NIST SP 800-34 + AWS Well-Architected Reliability Pillar (umbrella)

> In the context of a B2B SaaS paved-road needing a documented disaster recovery runbook for SOC2 audit, where NIST SP 800-34 + AWS Well-Architected Reliability Pillar are references, I decided NIST SP 800-34 + AWS WA Reliability as the DR runbook baseline, to achieve audit-recognized DR posture with RTO/RPO targets, accepting NIST's gov-compliance vocabulary.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **NIST SP 800-34 + AWS WA Reliability + 3-2-1 + monthly drills** | Industry-standard; comprehensive; tier-based RPO/RTO; 0 tokens | Documentation + drill cadence work |
| ITIL DR Management as primary | Mature framework | Less actionable than NIST + AWS WA |
| ISO 22301 BCM as primary | International cert | Org-level cert, not paved-road operational guide |
| Bespoke DR plan | Custom fit | Re-invents NIST; team drift |
| "Test on incident" | 0 effort | Untested backups commonly fail; industry anti-pattern |

## Decision

Adopt **NIST SP 800-34 + AWS Well-Architected Reliability Pillar + 3-2-1 backup rule + monthly restore drill + annual GameDay** as the canonical Backup+DR umbrella, **because** NIST SP 800-34 is the canonical contingency planning reference (US fed but globally adopted), AWS Well-Architected Reliability Pillar provides cloud-native operational patterns, the 3-2-1 rule is universally cited, monthly restore drills convert Schrödinger backups into proven backups, and tier-based RPO/RTO budgets prevent over-investment in low-value data — bespoke alternatives re-invent published frameworks and create team drift. 0 tokens.

### 1. RPO / RTO per tier

| Tier | Workload | RPO | RTO | Mechanism |
|---|---|---|---|---|
| T1 | App + customer data | 5 min | 4 h | WAL-G PITR (AgDR-0087) |
| T2 | Analytics + reporting | 24 h | 24 h | pg_back logical (AgDR-0088) |
| T3 | Old logs/metrics, dev env | 7 d | 7 d | restic snapshots (AgDR-0089) |

### 2. 3-2-1 backup rule

- **3** copies: primary Postgres + WAL-G archive + pg_back dump
- **2** media: disk (primary) + Object Storage (OVH per AgDR-0089)
- **1** off-site: OVH Object Storage in alternate region

### 3. Monthly restore drill

`docs/dr/restore-drill-template.md`:
1. First Monday of month
2. Restore latest WAL-G PITR to staging
3. Verify row counts on critical tables
4. Re-verify audit log Merkle hash chain (AgDR-0136)
5. Sample query equivalence (5 representative queries)
6. Smoke test critical user flows (login + primary CTA)
7. Document RTO actual vs target in `docs/dr/restore-drills/<YYYY-MM>.md`

### 4. Annual full DR drill (GameDay)

Simulate OVH-region loss (AgDR-0089 trip wire scenario):
- Provision target infra in alternate region (OpenTofu AgDR-0101 replay)
- Full restore from offsite backup
- End-to-end RTO measurement
- Full team participation
- Document in `docs/dr/annual-drill-<YYYY>.md`

### 5. Full-region-loss runbook (10 steps)

```
1. Declare incident, page on-call (P1, AgDR-0122 alerting)
2. Verify scope (single VM vs full region)
3. Provision target infrastructure (OpenTofu in alternate region)
4. Restore Postgres (WAL-G to last consistent point)
5. Restore object storage (restic to fresh SeaweedFS)
6. Restart services (Docker Compose, AgDR-0100)
7. Verify audit log Merkle (AgDR-0136)
8. Verify smoke tests
9. Flip Caddy DNS (AgDR-0103)
10. Post-mortem within 5 business days
```

### 6. GDPR Article 17 backup interaction (extends AgDR-0133)

- Erasure honored in primary system immediately
- Data remains in backups until retention rotation
- Acceptable per EDPB Guidelines provided documented
- Accelerated purge runbook documented but invasive (WAL-G re-baseline) — used only on regulator order

### 7. Trip wires

- **RPO < 5 min** (sub-minute) → evaluate streaming replication + cluster failover (Patroni or Stolon); separate AgDR revision
- **RTO < 1 hour** → hot-standby alternate region; significant cost — only on tier-1 SLA upgrade
- **Multi-region active-active**: separate ADR; out of v1 scope
- **Quarterly full DR drills** instead of annual: if compliance audit requires

## Consequences

### Cost

NIST SP 800-34 + AWS WA = **€0** (public docs). Drill execution time absorbed in on-call rotation.

### Anti-patterns explicitly forbidden

- Backups untested between incidents (Schrödinger backups)
- Same retention for all data tiers (over-invest in low-value)
- Skipping audit log Merkle re-verification post-restore
- Bespoke DR plan diverging from NIST/AWS WA framework
- Backup target same physical region as primary (3-2-1 violation)
- Manual ad-hoc restore on incident (use the documented runbook)

### Token budget

McKinley innovation tokens spent: **0**. NIST SP 800-34 + AWS Well-Architected Reliability Pillar are industry-standard.

## Baseline & Deviations

**Baseline:** [NIST SP 800-34 Rev 1 — Contingency Planning Guide](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-34r1.pdf) + [AWS Well-Architected Framework — Reliability Pillar](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html) — **Accessed:** 2026-05-12 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20260515100508/https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-34r1.pdf <!-- # agdr-skip-url-check -->
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| RPO/RTO targets | NIST 800-34 + AWS WA define RPO/RTO as required planning artefacts; do not prescribe values | Three-tier budget: T1 (app + customer data) RPO 5min / RTO 4h; T2 (analytics) RPO 24h / RTO 24h; T3 (old logs + dev env) RPO 7d / RTO 7d | Tiered values calibrated to our WAL-G + pg_back + restic stack; prevents over-investment in low-value data |
| Restore-test cadence | AWS WA "Test reliability" recommends GameDays; cadence not fixed | Monthly restore drill (first Monday) to staging + annual full DR drill (GameDay) | Monthly cadence converts Schrödinger backups into proven backups; annual full-region drill matches AWS WA GameDay convention |
| 3-2-1 backup rule | US-CERT historical guidance; AWS WA recommends multiple media + offsite | Explicit policy: 3 copies (primary + WAL-G + pg_back), 2 media (disk + Object Storage), 1 off-site (OVH alternate region) | Already implicitly satisfied; documenting as explicit policy enables auditor evidence + protects from drift |
| Audit-log post-restore verification | NIST 800-34 mentions integrity verification generically | Mandatory Merkle hash-chain re-verification of immutable audit log (per AgDR-0136) before declaring system production-ready post-restore | Sharper than baseline: restore that breaks the hash chain = compromised backup OR restore pipeline bug — both block prod traffic |
| Full-region-loss runbook | NIST 800-34 + AWS WA describe the activities; do not provide a 10-step paved-road runbook | Concrete 10-step ordered runbook: declare incident → verify scope → provision target infra (OpenTofu) → restore Postgres (WAL-G) → restore object storage (restic) → restart services (Compose) → verify audit Merkle → verify smoke tests → flip Caddy DNS → post-mortem in 5 business days | Operationalises baseline activities into our specific tool chain; removes "what next?" ambiguity during real incident |
| GDPR Article 17 backup interaction | NIST 800-34 silent on regulatory erasure; EDPB Guidelines permit backup retention if erasure honoured in primary + documented | Erase from primary immediately; backups roll off via standard retention; accelerated purge runbook documented but invasive (WAL-G re-baseline) — only on regulator order | Aligns with EDPB framing; cross-references AgDR-0133 |

## Artifacts

- DR runbook: `docs/dr/full-region-loss-runbook.md`
- Restore drill template: `docs/dr/restore-drill-template.md`
- Annual drill log: `docs/dr/annual-drill-<YYYY>.md`
- RPO/RTO tier table: section 1 of this AgDR
- Extends: AgDR-0087 / 0088 / 0089 / 0133 (cross-reference RPO/RTO + drill cadence)

External sources:

- [NIST SP 800-34 Rev 1 — Contingency Planning Guide](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-34r1.pdf) <!-- # agdr-skip-url-check -->
- [AWS Well-Architected Framework — Reliability Pillar](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html)
- [AWS Well-Architected — GameDays](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/test-reliability.html)
- [3-2-1 backup rule (US-CERT origin)](https://www.cisa.gov/sites/default/files/publications/data_backup_options.pdf)
- [ITIL DR Management (cross-reference)](https://www.axelos.com/certifications/itil-service-management)
- [ISO 22301 Business Continuity Management (cross-reference)](https://www.iso.org/standard/75106.html)
