---
id: AgDR-LOCAL-0010
timestamp: 2026-05-28T23:59:59Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
---

# LIMS quality stack — cross-module `QualityValidation` + `OutOfSpecAlert` + `StandardProcedure` via opaque `(sourceModule, entityId)` references (ISO 17025 / ISO 9001 / ICH-aligned)

> In the context of OLS LIMS positioning, facing cross-module review/OOS/SOP needs, I decided 3 dedicated tables with opaque `(sourceModule, entityId)` refs aligned ISO 17025 / 9001 / ICH, accepting no FK enforcement.

## Context

- OLS positions itself as **"LIMS accessible vs LIMS enterprise"** ([`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §3) — same LIMS functionalities as STARLIMS / LabWare / Benchling Quality (traceability, audit trail, quality control, stock management) in a modern accessible UI. The quality stack is the **regulatory-flavour distinguisher** vs a generic study app.
- Three cross-cutting quality concerns apply to any module producing observed scientific data (bacteriology, mycology, notebook, cell-culture, microplate, cell-count, …):
  - **Validation/review**: any entity may be submitted to a reviewer (PI / lab manager / quality officer) for approval. Lifecycle: `PENDING → APPROVED | REJECTED`. Aligned with ISO 17025 §"Process Requirements" — *"the activities to ensure that results are based on accepted science and aimed at technical validity"* ([Wikipedia: ISO/IEC 17025](https://en.wikipedia.org/wiki/ISO/IEC_17025)).
  - **Out-of-Specification (OOS) alert**: a measurement falls outside expected range → tracked alert with investigation + resolution lifecycle. Lifecycle: `OPEN → INVESTIGATED → RESOLVED`. Pharma-canonical pattern (FDA Guidance for Industry — Investigating OOS Test Results, 2006).
  - **Standard Operating Procedure (SOP)**: versioned written instructions per task — ICH-defined as *"detailed, written instructions to achieve uniformity of the performance of a specific function"* ([Wikipedia: Standard operating procedure](https://en.wikipedia.org/wiki/Standard_operating_procedure)). Lifecycle: `DRAFT → ACTIVE → ARCHIVED`. ISO 9001 explicitly requires *"the determination of processes (documented as standard operating procedures)"* ([Wikipedia: Standard operating procedure](https://en.wikipedia.org/wiki/Standard_operating_procedure)).
- Current OLS implementation (3 backend modules + 3 Prisma tables):
  - [`QualityValidation`](../../../apps/api/prisma/schema.prisma) (line 100): `sourceModule: String + entityId: BigInt` opaque ref + `status: ValidationStatus` (`PENDING/APPROVED/REJECTED`) + `submittedBy` + `validatedBy` + `validatedAt` + `comments` + `ownerId` + soft-delete.
  - [`OutOfSpecAlert`](../../../apps/api/prisma/schema.prisma) (line 76): `sourceModule + entityId` + `parameter` + `expectedMin/expectedMax` + `actualValue` + `status: OosStatus` (`OPEN/INVESTIGATED/RESOLVED`) + `investigationNotes` + `resolvedBy/resolvedAt` + `detectedAt` + soft-delete.
  - [`StandardProcedure`](../../../apps/api/prisma/schema.prisma) (line 376): `title + version + content + category + status: SopStatus` (`DRAFT/ACTIVE/ARCHIVED`) + `approvedBy/approvedAt + effectiveDate + reviewDate + tags + notes + collectionId` + soft-delete. SOPs are **standalone documents** (no `sourceModule + entityId` ref — they describe procedures, not entities).
- Cross-cutting pattern consistency: `QualityValidation` and `OutOfSpecAlert` use the same `(sourceModule, entityId)` opaque ref as [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (Annotation / SignetItem / UserFavorite / ArchiveEntry). The cross-module decoupling pattern composes.
- The paved road has no AgDR on LIMS quality stack — generic B2B SaaS has no quality-validation / OOS / SOP infrastructure. Confirmed gap via `grep -i "quality|validation|oos|sop|iso.17025" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — 3 dedicated tables (`QualityValidation` + `OutOfSpecAlert` + `StandardProcedure`) with `(sourceModule, entityId)` opaque refs for the first 2 + standalone SOPs (chosen — current implementation, formalised)** | Aligned with ISO 17025 §"Process Requirements" + ISO 9001 SOP requirement + ICH Q9 quality risk management vocabulary; one cross-module SPI per quality concern (validation / OOS / SOP); opaque refs compose with [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) cross-module metadata pattern; lifecycle enums are textbook (PENDING/APPROVED/REJECTED, OPEN/INVESTIGATED/RESOLVED, DRAFT/ACTIVE/ARCHIVED); no LIMS schema invention | No FK integrity on opaque refs (same trade-off as [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md)); regulatory-grade compliance (21 CFR Part 11 e-signatures, full audit trail diff) is partial — trip-wires (b) and (c) bridge |
| B — Merged single `QualityRecord` table with a `type: VALIDATION \| OOS \| SOP` discriminator | Maximum schema parsimony | Loses per-domain field specialisation (OOS needs `expectedMin/Max/actualValue` numeric fields; SOP needs `version + content + reviewDate`); query patterns diverge per type; analytics queries fragment |
| C — Per-module embedded quality fields (each module table gets `validationStatus`, `oosStatus`, `sopLinkId` columns) | DB-level FK integrity; no opaque ref | Schema bloat across ~15 LIMS modules × 3 quality concerns = ~45 columns + 15 enums to maintain; defeats the cross-module SPI; new LIMS module = 3 schema additions; analytics ("all OOS open across the lab") becomes a 15-way UNION |
| D — External eQMS integration (MasterControl, Veeva QualityOne, …) | Authoritative regulated-quality system; reduces in-house code | Enterprise pricing (5-6 figures/year per AgDR-0027 rejected SaaS quality stack); breaks self-hosted sovereignty ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique); over-engineering for OLS audience (academic labs + SMEs, not regulated pharma manufacturing) |
| E — Generic comment threads only (no formal lifecycle, just discussion) | Simplest; no schema | Loses ISO/ICH alignment; no audit-trail-grade tracking of who-approved-what; degrades to "Slack for the lab" not "LIMS for the lab" — abandons the regulatory positioning |

## Decision

Chosen: **Option A — 3 dedicated tables (`QualityValidation` + `OutOfSpecAlert` + `StandardProcedure`) with opaque `(sourceModule, entityId)` refs for the cross-module two, standalone SOPs**, because:

1. **ISO 17025 § "Process Requirements" alignment**: the standard requires *"a quality system aimed at producing valid results consistently"* with *"activities to ensure that results are based on accepted science and aimed at technical validity"* ([Wikipedia: ISO/IEC 17025](https://en.wikipedia.org/wiki/ISO/IEC_17025)). `QualityValidation` (`PENDING → APPROVED | REJECTED`) is the canonical reviewer-approval workflow ISO 17025 prescribes. The status enum + submitter/validator fields produce the audit trail the standard demands.

2. **ISO 9001 SOP requirement**: ISO 9001 *"essentially requires the determination of processes (documented as standard operating procedures)"* ([Wikipedia: SOP](https://en.wikipedia.org/wiki/Standard_operating_procedure)). `StandardProcedure` with versioning + `effectiveDate / reviewDate` + `DRAFT/ACTIVE/ARCHIVED` lifecycle matches the ISO 9001 process documentation requirement.

3. **ICH SOP definition adopted**: ICH defines SOPs as *"detailed, written instructions to achieve uniformity of the performance of a specific function"*. `StandardProcedure.content + title + version` is the direct mapping. `tags + category + collectionId` adds organisational metadata (categorise / collect SOPs per [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) Collection pattern).

4. **OOS as a pharma-canonical pattern**: the `OPEN → INVESTIGATED → RESOLVED` lifecycle mirrors the FDA OOS investigation framework (2006 Guidance for Industry). `expectedMin/Max + actualValue` captures the OOS quantitatively; `investigationNotes + resolvedBy/At` captures the investigation conclusion. Not regulated-pharma-grade (no 21 CFR Part 11 e-signatures — trip-wire b) but the data shape supports the upgrade.

5. **Opaque refs compose with [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md)**: `(sourceModule, entityId)` is the same cross-module reference convention OLS already uses for Annotation / SignetItem / UserFavorite / ArchiveEntry. Adding a 36th module = 0 schema changes to the 3 quality tables. Module-decoupling rule fondamentale ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) extends to quality.

6. **Sovereignty (Option D rejected)**: external eQMS systems (MasterControl, Veeva) are enterprise-priced + cloud-hosted-only; OLS's self-hosted positioning ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique) is load-bearing for the academic / SME audience. In-house quality stack respects that.

7. **Override mechanism**: paved-road has no decision on LIMS quality. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The LIMS quality stack is non-generalisable.

8. **Boring choice (0 McKinley innovation tokens)**: ISO 17025 + ISO 9001 + ICH + FDA OOS are 25+-year-old international standards. OLS borrows wholesale.

9. **`standard-adoption` synthesis kind**: this AgDR adopts ISO 17025 process requirements + ISO 9001 SOP requirement + ICH SOP definition + FDA OOS pattern verbatim. Not `meta-policy`.

## Consequences

### Canonical config

[`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) — 3 models + 3 enums (verification_config):

| Model | Standard alignment | Lifecycle | Cross-module ref |
|---|---|---|---|
| [`QualityValidation`](../../../apps/api/prisma/schema.prisma) | ISO 17025 §Process Requirements (reviewer approval) | `PENDING → APPROVED \| REJECTED` (enum `ValidationStatus`) | `sourceModule + entityId` |
| [`OutOfSpecAlert`](../../../apps/api/prisma/schema.prisma) | FDA Guidance — Investigating OOS Test Results | `OPEN → INVESTIGATED → RESOLVED` (enum `OosStatus`) | `sourceModule + entityId` (+ `parameter`, `expectedMin/Max`, `actualValue`) |
| [`StandardProcedure`](../../../apps/api/prisma/schema.prisma) | ISO 9001 + ICH SOP definition | `DRAFT → ACTIVE → ARCHIVED` (enum `SopStatus`) | standalone (`title + version + content`; optional `collectionId` for grouping) |

### Cross-module SPI consumption

Any module producing scientific data can submit validations + raise OOS alerts:

```typescript
// Generic per-module call sites (NOT a typed SPI — opaque ref via sourceModule string)
await qualityValidationService.submit({
  sourceModule: 'bacteriology',
  entityId: bacterialStrain.id,
  ownerId: user.id,
});

await oosAlertService.raise({
  sourceModule: 'cell-count',
  entityId: cellCountRecord.id,
  parameter: 'totalWbc',
  expectedMin: 4000, expectedMax: 11000, actualValue: 18500,
  ownerId: user.id,
});

await sopService.findActive({ category: 'gram-staining' });  // SOPs queried by category, not entity
```

The frontend `EntityActionsBar` ([LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md)) MAY add a "Submit for review" + "Flag OOS" button per module when relevant.

### Supervision relationships ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)) interaction

The reviewer of a QualityValidation is typically the **supervisor** of the submitter (per `SupervisionRelationship` from LOCAL-0006). When a student submits, the system auto-suggests their supervisor as `validatedBy`. Not enforced — multi-org / shared validation is possible — but is the default routing.

### Trip-wires (must re-evaluate before / when these change)

- **(a) Audit trail granularity**: today `QualityValidation` records the final decision (`validatedBy + validatedAt + comments`) but not the full edit history. ISO 17025 + 21 CFR Part 11 demand full diff tracking. Bridge via [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (immutable audit logs) — every UPDATE of a QualityValidation row should generate an audit-log entry. Audit the gap.
- **(b) 21 CFR Part 11 e-signatures**: today `validatedBy` is a string (display name). For pharma-grade compliance, the validator's identity must be cryptographically bound to their session at decision time (MFA challenge per [AgDR-0185](../AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) + JWT bind). Activate when OLS targets pharma customers.
- **(c) ICH Q9 risk-based scoring**: today OOS alerts have no severity scoring. ICH Q9 prescribes risk-based investigation depth. Add `OutOfSpecAlert.severity: Severity` (`LOW/MEDIUM/HIGH/CRITICAL`) when risk-based triage becomes operationally needed.
- **(d) SOP version supersession**: today SOP `version: String` is free-text. When SOPs supersede each other, add `supersedesId: BigInt?` FK + a `latestVersion()` query. Today the only path is to manually ARCHIVE the old one + DRAFT the new one — works, but loses the chain.
- **(e) SOP-to-entity link (which SOP was used for this measurement?)**: today there's no link between a measurement and the SOP followed. If audit-grade traceability demands it, add a polymorphic `SopExecution(sopId, sourceModule, entityId)` join — same opaque pattern.
- **(f) Validation auto-routing rules**: today validation is human-submitted. If certain entity types should auto-submit (e.g. every NotebookEntry needs counter-signature), add a per-module `autoValidate: boolean` declaration on the module manifest ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)).
- **(g) Quality metrics dashboard**: a future Quality dashboard module aggregates ValidationStatus + OosStatus + SOP ACTIVE counts as KPIs (per AgDR-0125 Grafana). Trip-wire activates when quality dashboards become a product asset.
- **(h) Drift in `OosStatus` lifecycle**: the 3-state lifecycle is FDA-canonical but some labs use intermediate states (e.g. `LAB_ERROR_CONFIRMED` for invalidated tests). Extend the enum carefully if needed.

## Baseline & Deviations

**Baseline:** [Wikipedia — ISO/IEC 17025 (General requirements for testing/calibration labs)](https://en.wikipedia.org/wiki/ISO/IEC_17025) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://en.wikipedia.org/wiki/ISO/IEC_17025
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Audit trail granularity | ISO 17025 §"Process Requirements" + 21 CFR Part 11 require full diff history of quality records | OLS records final decision + comments; full edit history via [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) immutable audit log (trip-wire a) | Sufficient for academic / SME labs; pharma compliance is trip-wire (b) activation |
| E-signatures | 21 CFR Part 11 mandates cryptographic e-signatures bound to identity + time | OLS records `validatedBy: String` (display name) | Honor system for v1; MFA-bound e-sig at trip-wire (b) when OLS targets pharma |
| SOP versioning | ISO 9001 + ICH require document control with full version history + change rationale | OLS `version: String` is free-text + lifecycle status; supersession is manual (ARCHIVE old, DRAFT new) | Adequate for academic / SME; trip-wire (d) adds explicit supersedes link if needed |
| Risk-based investigation | ICH Q9 prescribes risk-based investigation depth | OLS OOS has no severity scoring | Add severity field at trip-wire (c) when risk-triage becomes operational |
| OOS lifecycle states | FDA Guidance distinguishes "Phase I (lab investigation)" + "Phase II (full investigation)" | OLS conflates as single `INVESTIGATED` state | Sufficient for academic / SME labs; trip-wire (h) extends if regulated-pharma adoption |
| Cross-module ref form | Per-domain dedicated quality tables per ISO model | OLS opaque `(sourceModule, entityId)` cross-module ref | Composes with [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) cross-module metadata pattern; 0 schema change per new LIMS module. ISO doesn't prescribe schema, only the data attributes — both satisfy the spec |

## Artifacts

- This AgDR
- [Wikipedia — ISO/IEC 17025 (Testing and Calibration Laboratories)](https://en.wikipedia.org/wiki/ISO/IEC_17025) — community-repo SourceTier — primary baseline for QualityValidation
- [Wikipedia — Standard Operating Procedure (ISO 9001 + ICH definitions)](https://en.wikipedia.org/wiki/Standard_operating_procedure) — community-repo SourceTier — SOP definition + ISO 9001 process documentation requirement
- [FDA — Guidance for Industry: Investigating Out-of-Specification (OOS) Test Results for Pharmaceutical Production (2006)](https://www.fda.gov/media/71001/download) — standards-body SourceTier — OOS lifecycle (Phase I lab investigation + Phase II full investigation)
- [ICH Q9 — Quality Risk Management](https://www.ich.org/page/quality-guidelines) — standards-body SourceTier — risk-based investigation depth (trip-wire c)
- [ICH Q10 — Pharmaceutical Quality System](https://www.ich.org/page/quality-guidelines) — standards-body SourceTier — overall pharmaceutical QMS context
- [21 CFR Part 11 — Electronic Records / Electronic Signatures](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11) — standards-body SourceTier — e-signature requirements (trip-wire b)
- Code surface this AgDR governs:
  - [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) — canonical config (verification_config); 3 models (`QualityValidation`, `OutOfSpecAlert`, `StandardProcedure`) + 3 enums
  - [`apps/api/src/modules/validation/`](../../../apps/api/src/modules/validation) — validation backend service
  - [`apps/api/src/modules/oos-alert/`](../../../apps/api/src/modules/oos-alert) — OOS backend service
  - [`apps/api/src/modules/sop/`](../../../apps/api/src/modules/sop) — SOP backend service
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) — immutable audit logs (trip-wire a)
  - [AgDR-0185](../AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) — MFA (trip-wire b e-signature binding)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — module-registry pattern this AgDR extends
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — supervision relationships drive validator auto-routing
  - [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) — opaque `(sourceModule, entityId)` cross-module ref pattern this AgDR composes with
  - Future P1-5 (ELN notebook lifecycle DRAFT/IN_REVIEW/SIGNED) — uses QualityValidation for counter-signature