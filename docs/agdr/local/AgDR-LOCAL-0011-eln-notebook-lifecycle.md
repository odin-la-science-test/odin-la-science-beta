---
id: AgDR-LOCAL-0011
timestamp: 2026-05-29T00:00:01Z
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

# ELN notebook lifecycle — `NotebookEntryStatus` (DRAFT → IN_REVIEW → SIGNED) + author + counter-signature (FDA 21 CFR Part 11 / OECD GLP-aligned)

> In the context of OLS Electronic Lab Notebook, facing regulated lab record-keeping, I decided 3-state lifecycle (DRAFT/IN_REVIEW/SIGNED) + double-signature + template enum, FDA 21 CFR Part 11 / GLP-aligned, accepting honor-system v1.

## Context

- OLS ships a notebook module ([`apps/api/src/modules/notebook/`](../../../apps/api/src/modules/notebook), [`apps/web/src/features/notebook/`](../../../apps/web/src/features/notebook)) for Electronic Lab Notebook (ELN) use — Wikipedia defines an ELN as *"a computer program designed to replace paper laboratory notebooks"* ([Electronic lab notebook](https://en.wikipedia.org/wiki/Electronic_lab_notebook)). OLS's positioning ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §3) explicitly compares with **Benchling** (the dominant cloud ELN/LIMS), so the lifecycle has to be regulatory-flavoured enough to be a credible LIMS-grade alternative — not paper-notebook-shaped scratchpad.
- Current OLS implementation ([`schema.prisma:782-840`](../../../apps/api/prisma/schema.prisma)):
  - `enum NotebookEntryStatus { DRAFT, IN_REVIEW, SIGNED }` — 3-state lifecycle (line 782).
  - `enum NotebookEntryTemplate { PROTOCOL, OBSERVATION, RESULT, BLANK }` — 4 entry shapes matching the scientific method (protocol design, observation log, result write-up, freeform).
  - `enum AlertPriority { LOW, MEDIUM, HIGH, CRITICAL }` — entry-level urgency flag (independent of OOS alerts from [LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md)).
  - `NotebookEntry`: 19 fields including `signedBy / signedAt + counterSignedBy / counterSignedAt` (double-signature), `template` + `status` enums, `projectId` (project anchor), `assigneeId` (delegated entry author), `dueDate`, `linkedEquipmentIds: Json`, `sopId` (which SOP from [LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md)).
- The double-signature pattern is the standard ELN regulated-record convention:
  - **Author signature** (`signedBy + signedAt`): the person who created/finalized the entry. Closes the lifecycle from DRAFT/IN_REVIEW to SIGNED.
  - **Counter-signature** (`counterSignedBy + counterSignedAt`): supervisor/PI/study director review. The "witness" signature pattern in regulated electronic records, mirroring paper-notebook witness signing.
- Industry baseline standards:
  - **FDA 21 CFR Part 11** ([Wikipedia](https://en.wikipedia.org/wiki/21_CFR_Part_11)) regulates *"electronic records and electronic signatures (ERES)"* for drug/medical-device/biotech entities. Mandates *"controls, including audits, system validations, audit trails, electronic signatures, and documentation"*. OLS v1 is honor-system (display-name signatures); trip-wire (b) bridges to crypto-bound MFA-attested e-signatures when targeting regulated customers.
  - **OECD GLP** ([Wikipedia](https://en.wikipedia.org/wiki/Good_laboratory_practice)) requires *"methods of safety tests be transparent and so detailed that a different laboratory using it will get the same result"*. The 4-template enum (PROTOCOL = methods, OBSERVATION = real-time log, RESULT = outcome, BLANK = freeform) enforces this transparency at the entry-shape grain.
  - **ISO/IEC 17025 §7.5 Technical Records** ([LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) baseline) requires versioned + signed lab records.
- Reference ELN vendors (audience competitors):
  - **Benchling** — cloud-only, enterprise-priced, full 21 CFR Part 11 compliance bundle. OLS positions as accessible alternative.
  - **LabArchives** — academic-targeted cloud ELN, integration with university IdP. Similar competitive positioning.
  - **eLabFTW** — open-source self-hosted ELN, AGPL-3.0, used in academic labs (closest peer to OLS positioning + sovereignty). Has the same `DRAFT → SIGNED` lifecycle + countersignature pattern.
- The paved road has no AgDR on ELN — non-generalisable to non-lab SaaS. Confirmed gap via `grep -i "notebook|eln|electronic.lab|countersign" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — 3-state lifecycle (`DRAFT → IN_REVIEW → SIGNED`) + double-signature (`signedBy`/`signedAt` + `counterSignedBy`/`counterSignedAt`) + 4-template enum (PROTOCOL/OBSERVATION/RESULT/BLANK) + `alertPriority` + `dueDate` + `projectId`/`assigneeId`/`sopId` anchors (chosen — current implementation, formalised)** | Aligned FDA 21 CFR Part 11 ERES principle (signature + timestamp + audit trail); aligned GLP transparency requirement (4 templates structure the entry); aligned OLS LIMS positioning vs Benchling/eLabFTW; intermediate `IN_REVIEW` state captures the asynchronous review window (entry submitted, awaiting countersig); `sopId` link records which procedure was followed (LOCAL-0010 trip-wire e activation); `linkedEquipmentIds` traces equipment used; honor-system v1 signatures + trip-wire (b) crypto-bind upgrade path; matches eLabFTW (the AGPL incumbent OLS peers with on sovereignty) | Honor system v1 is not pharma-compliant (no crypto-bound identity proof); `counterSignedBy` is optional — some entries may stay author-signed only; `linkedEquipmentIds: Json` is denormalised (no FK enforcement on the array) |
| B — 2-state lifecycle (DRAFT → SIGNED only) | Simpler | Loses the asynchronous-review window — author either commits immediately or never; counter-signature timing is unclear; doesn't match GLP "review then countersign" workflow |
| C — Free-form notebook (text only, no lifecycle, no signatures) | Maximum freedom | Abandons LIMS positioning; degrades to paper-replacement diary; loses regulatory credibility; loses traceability |
| D — External ELN integration (Benchling / eLabFTW Cloud / LabArchives) | Vendor-managed compliance | Cloud-only or enterprise pricing — breaks self-hosted sovereignty ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique); duplicates the OLS notebook module; defeats the unified-platform pitch |
| E — Single-signature only (`signedBy` without countersig) | Simpler — one signature per entry | Loses the GLP / 21 CFR Part 11 witness-signature pattern; doesn't match the typical PI/student workflow where supervisor countersigns the student's entries |
| F — Free-text `status: String` instead of enum | Maximum extensibility | Loses Postgres-enforced constraint; CASL switch loses exhaustiveness; status taxonomy erosion |

## Decision

Chosen: **Option A — 3-state lifecycle + double-signature + 4-template enum + project/assignee/SOP anchors + linked equipment**, because:

1. **Aligned FDA 21 CFR Part 11 ERES principle**: the regulation establishes that *"electronic documentation achieves equivalency with paper records"* when accompanied by *"controls, including audits, system validations, audit trails, electronic signatures"* ([Wikipedia: 21 CFR Part 11](https://en.wikipedia.org/wiki/21_CFR_Part_11)). The `signedBy + signedAt` pair + the immutability-after-SIGN convention (trip-wire a) build the ERES audit trail. The honor-system v1 displays the name; trip-wire (b) crypto-binds the signature.

2. **Aligned OECD GLP transparency**: GLP requires *"methods of safety tests be transparent and so detailed that a different laboratory using it will get the same result"* ([Wikipedia: GLP](https://en.wikipedia.org/wiki/Good_laboratory_practice)). The 4-template enum (`PROTOCOL` = methods specification; `OBSERVATION` = real-time bench log; `RESULT` = outcome write-up; `BLANK` = freeform) structures the entry to satisfy transparency-by-design.

3. **Aligned ISO/IEC 17025 §7.5 Technical Records**: the standard mandates versioned + signed lab records. OLS's `status + signedBy + counterSignedBy` chain matches.

4. **3-state lifecycle captures asynchronous review** (Option B rejected): `IN_REVIEW` is the load-bearing intermediate — the author submits, supervisor receives notification ([P1-7 future](BACKLOG-LOCAL.local.md) Notification provider), countersigns at their convenience. A 2-state lifecycle conflates submission and countersignature timing.

5. **Double signature mirrors paper-notebook witness pattern** (Option E rejected): the supervisor/PI/study-director countersignature is the regulated-record convention. eLabFTW (the open-source AGPL peer) implements exactly this pattern.

6. **Self-hosted sovereignty** (Option D rejected): OLS positions explicitly as self-hosted European SaaS ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique). Outsourcing notebooks to Benchling/LabArchives Cloud breaks the pitch.

7. **SOP linkage closes the [LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) trip-wire (e) loop**: `NotebookEntry.sopId: BigInt?` records which Standard Procedure was followed for this entry. Audit-grade traceability: SOP → measurement evidence.

8. **Equipment / project / assignee linkage**: `linkedEquipmentIds + projectId + assigneeId` enables cross-LIMS queries ("all entries on equipment X in study Y by student Z").

9. **Override mechanism**: paved-road has no decision on ELN. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). Non-generalisable to non-lab SaaS.

10. **Boring choice (0 McKinley innovation tokens)**: 3-state ELN lifecycle + double-signature + structured-templates is the textbook regulated ELN pattern (Benchling, eLabFTW, LabArchives all converge).

11. **`standard-adoption` synthesis kind**: this AgDR adopts FDA 21 CFR Part 11 ERES + GLP transparency + ISO 17025 §7.5 verbatim. R44 not triggered by this synthesis kind.

## Consequences

### Canonical config

[`apps/api/prisma/schema.prisma:775-840`](../../../apps/api/prisma/schema.prisma) — `Notebook` + `NotebookEntry` + 3 enums.

### Lifecycle transitions (state machine)

```
        ┌──────┐  submit-for-review  ┌──────────┐  approve  ┌────────┐
[NEW] →│DRAFT │ ──────────────────→ │IN_REVIEW │ ─────────→│SIGNED  │
        └──────┘                     └──────────┘            └────────┘
           ↑                             │                       │
           │ ──── reject ←───────────────┘                       │
           │                                                     │
           └─── reopen (DRAFT) ──── only if not yet SIGNED ──────┘
```

Rules:
- `DRAFT` is editable.
- `IN_REVIEW` is read-only for the author; the reviewer can approve (→ SIGNED) or reject (→ DRAFT).
- `SIGNED` is immutable except for `counterSignedBy/At` (which closes the double-signature step).
- Hard-delete is forbidden post-SIGN (audit trail preservation per [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)); soft-delete via `deletedAt` only.
- **The generic per-field inline-edit capability ([AgDR-0202](../AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md)) — whether in a detail panel OR in a collection view (table cell, Kanban drag, calendar/gantt drag, etc., per [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) §3) — MUST consult this state machine**: a notebook entry is editable only in `DRAFT` (every `Inline*` field's `readOnly`/`disabled` and the view's `editable.fields[*].readOnly?(item)` predicate resolve `true` for `IN_REVIEW`/`SIGNED`), and signature fields (`signedBy/At`, `counterSignedBy/At`) are never inline-editable. The view-layer gate is a UX affordance only — the binding enforcement is the API guard in trip-wire (a).

### Auto-routing reviewer via supervisor relationship

Per [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md), when an entry transitions to IN_REVIEW, the default reviewer is the author's `SupervisionRelationship.supervisor` (within the current org context). If no supervisor exists, the entry awaits explicit reviewer assignment by an org `ADMIN`/`OWNER`.

### Notification integration

Per [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) `notificationProvider` SPI, notebook entries trigger notifications on:
- Author → reviewer when entry enters IN_REVIEW.
- Reviewer → author when entry returns to DRAFT (rejected) or progresses to SIGNED.
- Optional: reviewer reminder if `dueDate` approaches.

### Trip-wires (must re-evaluate before / when these change)

- **(a) Post-SIGN immutability enforcement — REQUIRED-NOW once inline / in-view editing ships on the notebook surface (promoted from future).** Today the state-transition rule is service-layer-enforced. The generic AgDR-0202 inline-edit capability issues a per-field `PATCH /api/<resource>/<id>` — **exactly the back-door this trip-wire guards** — and [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) §3 now lets that PATCH originate from a collection **view** (a table cell, a Kanban drag) as well as the detail panel. Therefore, **before** in-view/inline editing is enabled on `NotebookEntry`, a **DB-level trigger or Prisma extension MUST prevent `UPDATE` on `SIGNED` rows** (except `counterSignedBy/At`) — not merely the service layer or a hidden/disabled editor (a hidden editor is not a control). Pair with the [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) immutable audit log so every state change AND every accepted field edit is journaled (FDA 21 CFR Part 11 §11.10(e); per-field-blur edits coalesced in a 5-min window per AgDR-0202 trip-wire d).
- **(b) Crypto-bound e-signatures (21 CFR Part 11 §11.50/11.70)**: today `signedBy` stores the user's display name; for pharma-grade compliance, bind the signature to (i) MFA challenge at sign time ([AgDR-0185](../AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md)), (ii) reason-for-signature string, (iii) cryptographic hash of the entry content at sign time. Add `signatureManifestation: JSON` on the entry capturing the full signing record. Trip-wire activates when OLS targets pharma customers.
- **(c) Counter-signature mandatory vs optional**: today `counterSignedBy` is optional. If the lab's regulatory posture mandates it (GLP-flavoured study), add a per-Notebook or per-Project `requireCounterSign: boolean` to gate the SIGNED transition.
- **(d) Multi-witness countersignature**: today single countersignature. If multi-witness regimes appear (e.g. study director + QA officer + sponsor), evolve to a `NotebookEntrySignature` join table with a role column.
- **(e) Template extensibility**: the 4-template enum (PROTOCOL/OBSERVATION/RESULT/BLANK) covers the scientific method but not all entry shapes (e.g. SOP-deviation, OOS-investigation-log). When a 5th template is needed, add via single-statement Postgres enum migration. Resist speculative extension.
- **(f) Linked equipment integrity**: `linkedEquipmentIds: Json` (array of BigInt) is denormalised — no FK enforcement on the equipment IDs. Ship a periodic vacuum (BullMQ — same pattern as [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) trip-wire b) that strips dangling IDs.
- **(g) SOP-version pinning**: today `sopId: BigInt?` points to the SOP at write time, not the active SOP version at sign time. If a SOP is updated after the entry is signed, the linkage may misrepresent the procedure followed. Capture `sopVersion: String` at sign time alongside `sopId`.
- **(h) Linked OOS alerts**: today no explicit link between a NotebookEntry and an OutOfSpecAlert raised during it. If audit-grade traceability is needed, add a polymorphic `(sourceModule, entityId)` link or a dedicated `NotebookEntryOosLink` join. The `(sourceModule, entityId)` from [LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) on `OutOfSpecAlert` already supports this — just point `sourceModule='notebook'`, `entityId=NotebookEntry.id` when raising.
- **(i) Notebook-level vs entry-level versioning**: today `Notebook` is a container, individual entries are versioned implicitly via updatedAt/signedAt. If the regulatory posture demands explicit entry version history (vs single-row updatable), add a `NotebookEntryVersion` archive table — pair with [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md).
- **(j) `alertPriority` semantics**: today the priority is entry-scoped (urgent task / overdue review). If priority should propagate to the dashboard alert stream, integrate with [P1-7 future](BACKLOG-LOCAL.local.md) Notification provider; otherwise it's a UI badge only.

## Baseline & Deviations

**Baseline:** [Wikipedia — 21 CFR Part 11 (Electronic Records / Electronic Signatures)](https://en.wikipedia.org/wiki/21_CFR_Part_11) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://en.wikipedia.org/wiki/21_CFR_Part_11
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Signature crypto-binding | 21 CFR Part 11 §11.50/11.70: e-signatures must include identity-bound cryptographic proof | OLS v1: honor-system display-name `signedBy` | Sufficient for academic / SME labs; trip-wire (b) bridges when pharma compliance needed |
| Audit trail granularity | 21 CFR Part 11 §11.10(e): full audit trail of all changes | OLS v1: `createdAt + updatedAt` + state-transition log via [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) | Audit log captures the changes; trip-wire (a) tightens post-SIGN immutability |
| Witness signature | GLP convention: study director or witness countersigns | OLS: optional `counterSignedBy`, auto-routed to supervisor ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)) | Optional matches academic flexibility; mandatory countersign via trip-wire (c) per-Notebook policy |
| Template enforcement | GLP transparency requires structured documentation | OLS 4-template enum (PROTOCOL/OBSERVATION/RESULT/BLANK) | Direct adoption with `BLANK` escape hatch for non-regulated freeform notes |
| SOP version pinning | Audit-grade requires SOP version captured at signing time | OLS v1: `sopId` only (points to current row) | Trip-wire (g) adds `sopVersion` snapshot at sign time for compliance posture |

## Artifacts

- This AgDR
- [Wikipedia — Electronic lab notebook](https://en.wikipedia.org/wiki/Electronic_lab_notebook) — community-repo SourceTier — ELN concept + ERES + audit trail context
- [Wikipedia — 21 CFR Part 11](https://en.wikipedia.org/wiki/21_CFR_Part_11) — community-repo SourceTier — primary baseline for ERES principle + audit trail + e-signature requirements
- [Wikipedia — Good Laboratory Practice](https://en.wikipedia.org/wiki/Good_laboratory_practice) — community-repo SourceTier — GLP transparency principle (4-template enum justification)
- [eLabFTW — open-source self-hosted ELN](https://www.elabftw.net/) — vendor-docs SourceTier — closest peer to OLS (AGPL-3.0 + same self-hosted positioning); same DRAFT/SIGNED + countersignature pattern
- [Benchling — cloud ELN/LIMS](https://www.benchling.com/) — vendor-docs SourceTier — enterprise-cloud incumbent OLS positions against ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §3)
- [LabArchives — academic ELN](https://www.labarchives.com/) — vendor-docs SourceTier — academic-cloud reference
- Code surface this AgDR governs:
  - [`apps/api/prisma/schema.prisma:775-840`](../../../apps/api/prisma/schema.prisma) — canonical config (verification_config); `NotebookEntryStatus`, `NotebookEntryTemplate`, `AlertPriority` enums + `Notebook` + `NotebookEntry` models
  - [`apps/api/src/modules/notebook/`](../../../apps/api/src/modules/notebook) — backend service implementing lifecycle transitions
  - [`apps/web/src/features/notebook/`](../../../apps/web/src/features/notebook) — frontend entry editor with template selection + lifecycle UI
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) — immutable audit log (trip-wires a + b)
  - [AgDR-0185](../AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) — MFA (trip-wire b crypto-binding)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — notebook is a registered module per the registry pattern
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — supervisor-relationship-driven reviewer auto-routing
  - [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) — Annotation/Signet/Favorite/Archive applicable to NotebookEntry via `entityType='NotebookEntry'`
  - [AgDR-LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) — SOP linkage (`sopId`) closes trip-wire (e); OOS link (trip-wire h here) uses `sourceModule='notebook'`