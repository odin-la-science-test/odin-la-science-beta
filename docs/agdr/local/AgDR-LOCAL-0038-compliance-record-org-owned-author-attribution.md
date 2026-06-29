---
id: AgDR-LOCAL-0038
timestamp: 2026-06-12T10:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-06-20
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
governs:
  - apps/api/prisma/schema.prisma
---

# Lab/compliance records are organisation-owned with the author kept as an attribution field

> In the context of OLS's lab-record retention need, facing whether a compliance record belongs to its author or the lab, I decided records are organisation-owned (`organizationId`) with the author kept for attribution (`createdById`), scoped by CASL + org-`where` (not RLS), to satisfy ALCOA+/Part 11/ISO retention, accepting a one-way schema commit made cheap by zero production users now.

## Context

- OLS targets a broad range of lab segments — **no single beachhead is fixed** (per [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) / [AgDR-LOCAL-0041](AgDR-LOCAL-0041-customer-needs-market-fit-conformance-rubric.md)). Independently of segment, a lab must not lose access to its own records when an author leaves; for the **regulated/accredited** slice this is a hard requirement ("pass your inspection", ALCOA+/ISO retention), and it is good practice for all.
- **Today the lab-data modules are owner-scoped**: notebook/inventory/equipment/result/SOP/validation rows carry `ownerId` (the individual user), not `organizationId`. The beta code audit confirmed `where: { ownerId }` filtering across ~46 services → records become orphaned/inaccessible on member departure.
- **Gate A (existing AgDRs).** This maps onto, and must not contradict: [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) (the `Organization` tenant unit + memberships + supervision already exist); [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL + owner-scoped `where` is the isolation mechanism; tenant-RLS is **N/A** for single-tenant/owner-scoped OLS — its §"Consumer applicability" carve-out); [AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md) (sharing/visibility/fork over owner-scoped rows); [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) + [AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md) (the immutable audit trail + `createdById` attribution idiom already present, e.g. `Organization.createdById`).
- **Gate B (scope).** Local: this is OLS's academic/regulated business-domain mapping of how its own `kind:'product'` records relate to its `Organization` model — not a generalisable engineering primitive. No clean paved parent exists on *record ownership* (0135 is authorization, 0213 is sharing), so this is a net-new LOCAL.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **B — Org-owned record (`organizationId` owning FK) + author kept as `createdById` attribution + CASL/org-scoped `where` (chosen)** | Matches every regulatory + accreditation + research-record source unanimously; the lab retains records across departures (ALCOA+ Enduring/Available); attribution preserved (Attributable / Part 11 e-sig); reuses the existing `Organization` model + the `createdById` idiom; no tenant-RLS, so consistent with AgDR-0135's N/A carve-out | A schema migration on ~19 lab-data models; an `activeOrganization` request context must be resolved per call |
| A — Keep owner-owned; extend org-visibility + supervisor access so the lab *sees* records | Smaller diff; no ownership column | The record still legally *belongs to the individual*; an admin "share" can be revoked, and a hard user-deprovision orphans the record — fails ALCOA+ Enduring/Available; the lab's retention duty cannot rest on a sharing grant the member controls |
| C — Hard multi-org isolation boundary + Postgres tenant-RLS | Strongest isolation | Explicitly the AgDR-0135 **re-evaluation trigger**, not a beta change; breaks the legitimate cross-user sharing AgDR-LOCAL-0023 documents; months of re-architecture; over-engineered for years 0–2 |

## Decision

Chosen: **Option B — records are organisation-owned; the author is an attribution field; isolation stays CASL + org-scoped `where` (no tenant-RLS)**, because the official sources are unanimous (zero dissent across five independent clusters) that a lab/compliance record belongs to and is the responsibility of the **organisation**, while the authoring individual is a permanent **attribution / e-signature** reference — never the owner. PIC/S PI 041-1: *"The responsibility for good practices regarding data management and integrity lies with the manufacturer or distributor undergoing inspection,"* with *"Enduring"* and *"Available"* requiring records to persist and be retrievable *throughout the retention period independent of personnel*, and *"Attributable — it should be possible to identify the individual… that performed a recorded task."* ISO/IEC 17025: *"The laboratory shall implement the controls needed for the identification, storage, protection, back-up, archive, retrieval, retention time, and disposal of its records."* Research-record policy is blunt: *"your lab notebook does not belong to you; it belongs to your institution"* (PLOS). Option A cannot satisfy the Enduring/Available duty (a sharing grant is revocable and a deprovision orphans the row); Option C is the AgDR-0135 RLS re-evaluation trigger, out of scope for the beta.

Concrete schema delta (matching the existing `BigInt` / `createdById` / `onDelete` conventions):

```prisma
model <LabComplianceRecord> {
  id             BigInt   @id @default(autoincrement())
  organizationId BigInt   // OWNING entity — survives author departure (ALCOA+ Enduring/Available)
  createdById    BigInt?  // ATTRIBUTION ONLY — author/signer (Attributable; Part 11 §11.50 e-sig)
  // ... domain fields ...
  createdAt      DateTime @default(now()) @db.Timestamptz()
  updatedAt      DateTime @updatedAt @db.Timestamptz()

  // Owning org: Restrict, NEVER Cascade — deleting an org must not silently erase retained records.
  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  // Author: SetNull — de-provisioning a user must NOT delete/orphan the record; attribution tombstones.
  createdBy    User?        @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([organizationId])
  @@index([createdById])
}
```

Isolation (unchanged mechanism, new key): CASL ABAC condition `{ organizationId: '$user.activeOrganizationId' }` + every read/list injecting `where: { organizationId: { in: <caller's ACTIVE OrganizationMembership org ids> } }` — **not** `createdById = currentUser`. No `ENABLE ROW LEVEL SECURITY`, no `SET LOCAL app.tenant_id` (AgDR-0135 N/A carve-out preserved).

**Reversibility (AgDR-0233): one-way once records exist, two-way for the enforcement layer.** The CASL/`where` enforcement is a clean two-way door (AgDR-0135 `IAuthorization` swap). But adding `organizationId` to records that already carry authored, audited, legally-retained data is effectively one-way: ALCOA+ *Original/Enduring* forbids rewriting provenance, so a post-hoc backfill would *guess* the owning org of historical rows. **Zero users in prod is the cheap moment** (per `CLAUDE.local.md` override: `pnpm prisma migrate reset`): the column lands non-nullable from day one with no backfill and no ambiguous-ownership guess. Deferring converts a free schema edit into the most expensive class of late migration.

## Consequences

- **Schema migration** (build-phase, zero-users reset) adds `organizationId BigInt` (owning, `onDelete: Restrict`) to every `kind:'product'` lab/compliance model; `ownerId` is renamed/repurposed to `createdById` (attribution, nullable, `onDelete: SetNull`). The `BaseCollectionService` (AgDR-LOCAL-0032) becomes the single place that stamps `organizationId` from the caller's active org and scopes reads by org membership.
- **Request context**: an `activeOrganizationId` must be resolved per request from `OrganizationMembership` (status `ACTIVE`). Multi-org users pick/inherit an active org (AgDR-LOCAL-0006 trip-wire (c)).
- **Audit screen unblocked**: a lab-wide "who did what" review (the beta's #1 inspection artifact) becomes expressible — it filters the audit trail by `organizationId`, which only exists after this decision.
- **Trip-wire — GDPR erasure vs retention**: `createdById` is the author's personal data (Art. 5(1)(e) storage limitation). The org-owned record may be retained against an Art. 17 erasure request only where a **legal-obligation** basis applies (Art. 17(3)(b)) — solid for HOPITAL/regulated ENTREPRISE, weaker for a UNIVERSITE record with no statutory retention duty. `onDelete: SetNull` is the designed mitigation: null the author identifier to honour erasure while the org-owned record survives. Do **not** claim GDPR confers content ownership on the org — that is IP/employment law, out of scope here.
- **Trip-wire — enforcement-basis gradient**: org ownership is statutory for regulated tenants, institutional-policy-based for academic ones (both reach the same model; the erasure shield differs).
- **Out of scope**: this decides *control/retention/scoping ownership*, not IP ownership of scientific content (contract/employment law). Tenant-RLS remains the AgDR-0135 re-evaluation candidate if OLS ever adds a hard multi-org isolation boundary.
- Docs updated same commit (AgDR-0147): `architecture/backend.md` (the org-owned record idiom), `reference/modules.md` where record ownership is described.

## Baseline & Deviations

**Baseline:** [PIC/S PI 041-1 — Good Practices for Data Management and Integrity in Regulated GMP/GDP Environments (2021)](https://picscheme.org/docview/4234) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://picscheme.org/docview/4234
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- **Organisation is responsible for / owns the records** — PIC/S assigns data-integrity responsibility to "the manufacturer or distributor undergoing inspection"; ISO/IEC 17025 cl. 8.4 assigns record control to "the laboratory" → OLS `organizationId` owning FK.
- **Attribution is a separate, mandatory axis** — PIC/S "Attributable"; FDA 21 CFR Part 11 §11.50 "each electronic signature shall be unique to one individual" → OLS `createdById`, never replacing the owner.
- **Retention must survive personnel** — ALCOA+ "Enduring" + "Available" (MHRA/WHO/PIC/S); WHO TRS 1033 requires archived records to pass to independent data-management personnel for the full retention period → OLS `onDelete: Restrict` (org) + `SetNull` (author).

**Deviations:** none on the ownership model (Full alignment). Scope limit (not a deviation): the sources settle *control/responsibility/retention*; IP ownership of scientific content is left to contract/employment law and is explicitly out of scope. GDPR provides controllership + a retention shield, not content ownership — handled as a trip-wire above, not a deviation.

## Artifacts

- This AgDR
- [PIC/S PI 041-1 — Good Practices for Data Management and Integrity (2021)](https://picscheme.org/docview/4234) — standards-body — primary baseline (Enduring/Available/Attributable + responsibility on the regulated entity)
- [MHRA — 'GXP' Data Integrity Guidance and Definitions, Rev 1 (2018)](https://assets.publishing.service.gov.uk/media/5aa2b9ede5274a3e391e37f3/MHRA_GxP_data_integrity_guide_March_edited_Final.pdf) — standards-body — ALCOA+ + "the organisation needs to take responsibility for… the data they generate"
- [FDA — 21 CFR Part 11 (current CFR text)](https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml) — standards-body — record retrieval throughout retention (org duty) vs e-signature unique to one individual (attribution)
- [WHO TRS 1033 Annex 4 — Guideline on Data Integrity](https://cdn.who.int/media/docs/default-source/medicines/norms-and-standards/guidelines/inspections/trs1033-annex4-guideline-on-data-integrity.pdf) — standards-body — archived records pass to independent personnel for the retention period
- [PLOS Comp Biol — Ten Simple Rules for a Computational Biologist's Laboratory Notebook](https://pmc.ncbi.nlm.nih.gov/articles/PMC4565690/) — peer-reviewed — "your lab notebook does not belong to you; it belongs to your institution"
- Related: [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md), [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md), [AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md), [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md), [AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md)