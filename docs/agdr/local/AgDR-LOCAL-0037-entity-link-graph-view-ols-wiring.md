---
id: AgDR-LOCAL-0037
timestamp: 2026-06-11T00:00:00Z
agent: claude-code
model: claude-fable-5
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
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/module-registry/types.ts
governs:
  - apps/api/src/modules/entity-link/**
  - apps/api/src/common/collection/entity-ownership-resolver.ts
  - apps/api/src/modules/module-access/entity-vocabulary.ts
  - apps/web/src/components/modules/views/**
  - apps/web/src/lib/create-collection-page.tsx
reversibility: two-way
---

# OLS entity-link graph wiring — which 4 modules enable edges + the `graph` view in v1, the per-module enable gate, the lab edge vocabulary, and the ELN signed-immutability reconciliation (applies AgDR-0232)

> In the context of OLS applying AgDR-0232 (the open entity-link + `graph` kernel), facing 45+ modules that could opt in, I decided only phylogeny / projects / notebook / cell-culture enable edges in v1 behind a minimal per-module gate, keying every edge as an external `(entityType, entityId)` overlay so signed ELN entries stay immutable — accepting a per-module migration.

## Context

- AgDR-0232 is the **paved-road kernel**: a platform-wide, opt-in entity-link capability — a polymorphic edge super-table keyed on the AgDR-0231 canonical slug `(entityType, entityId)` for both endpoints — plus a `graph` view added to the AgDR-0207 catalogue. The kernel is **generic** (any module *can* declare edges). **This LOCAL is the OLS application**: which OLS modules turn it on in v1, the OLS lab edge-type vocabulary, and how the capability reconciles with OLS's regulated ELN — exactly the AgDR-0224 ↔ [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) generic/application division.
- **OLS already runs the substrate the kernel needs.** The opaque `(entityType, entityId)` overlay family is [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (annotation / signet / favorite / collection / archive on one `EntityActionsBar`); the canonical slug + morph map are [AgDR-0231](../AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md); the audit trail keyed `(entityType, entityId)` is [LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md); the open view registry + `registerView` + `customViews` is [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) (its microplate-plate / phylogeny-tree precedent). An entity-link edge is the **same opaque-reference mechanism applied to two endpoints instead of one** — it composes with what OLS already operates rather than introducing a new substrate.
- **The Rule-of-Three discipline bounds v1.** The capability is platform-wide and open, but *turning it on* is a per-module decision. Four modules have a concrete, recurrent edge need today (phylogeny lineage, project dependency, notebook→procedure provenance, cell-culture passage derivation); a second cluster (collections, storage-locations, references, organization) is a near-miss — plausible but not yet thrice-demanded — and is **deferred, not pre-enabled**, per the same near-miss restraint [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) and [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) trip-wires apply. **Grid modules are excluded by shape**: the microplate is a row/column plate grid (a `PlateViewer` custom view per LOCAL-0021), not a node-edge graph — wiring `graph` onto it would be a category error.
- **The hardest constraint is the ELN.** [LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) makes a `SIGNED` `NotebookEntry` immutable (FDA 21 CFR Part 11 ERES posture); its trip-wire (h) explicitly reserves "linked OOS alerts" as a future `(entityType, entityId)` link. Enabling edges on notebook entries must realize that trip-wire **without** mutating any signed record — the reconciliation in §3.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Open capability platform-wide; only phylogeny / projects / notebook / cell-culture enable edges + `graph` in v1, behind a minimal per-module enable gate; edges as an external `(entityType, entityId)` overlay; `graph` bound as a LOCAL-0021 custom view (chosen)** | Applies the AgDR-0232 kernel verbatim onto OLS's existing slug + overlay + view-registry substrate; v1 scope justified by the Rule-of-Three; the external-overlay keying makes edges on a SIGNED entry non-mutating (ELN-safe); the same both-endpoints gate retro-closes the latent BOPLA gap in favorites/annotation; reversible (capability flag) | One-time per-module enable migration (the 4 declare the gate fields); the deferred cluster waits |
| B — Enable edges on every collection module at once | Uniform, "free" graph everywhere | Most modules have no real edge demand (speculative); pollutes the graph with empty node sets; ignores the Rule-of-Three; forces grid modules into a node-edge shape they don't have |
| C — A bespoke per-domain join table per relationship (e.g. `PhylogenyLink`, `MilestoneDependency`) | Maximum type safety per edge | N× duplication of the exact `(entityType, entityId)` overlay LOCAL-0008 already generalised; no shared `graph` view; the AgDR-0232 Option-E anti-pattern, OLS-scoped |
| D — Store edges as FK columns / write them onto the entity row | Native Prisma `include` | **Violates ELN immutability** — an edge touching a SIGNED `NotebookEntry` would `UPDATE` the signed record (LOCAL-0011), breaking 21 CFR Part 11 §11.10(e); a non-starter |

## Decision

Chosen: **Option A** — OLS keeps the AgDR-0232 entity-link capability **platform-wide and open** (any module *can* opt in by declaring it) but **turns it on in v1 only for phylogeny, projects (gestion-projets), notebook (cahier-de-labo), and cell-culture (suivi-culture-cell)**, binds a `graph` custom view, and keys edges as an external `(entityType, entityId)` overlay — **because** that is the AgDR-0232 kernel applied to OLS's already-operating slug + overlay + view-registry substrate, the v1 module set is the Rule-of-Three-justified subset, and the external-overlay keying is the only form that satisfies the ELN immutability constraint.

### 1. Which modules enable edges + the `graph` view in v1

| Module (slug) | Why an edge / a graph is real today |
|---|---|
| **phylogeny** | `strain → phylogeny-node` placement is intrinsically a tree/graph; the LOCAL-0021 `phylogeny-tree` custom view already proves node-edge demand here |
| **projects** (`gestion-projets`) | `project-milestone → experiment` **dependency** edges (a Gantt/PERT DAG); projects already declare kanban/gantt views (LOCAL-0021) |
| **notebook** (`cahier-de-labo`) | provenance edges `notebook-entry → sop` and `notebook-entry → oos-alert` (realizes LOCAL-0011 trip-wire (h)) |
| **cell-culture** (`suivi-culture-cell`) | `derived-from` passage/cryo lineage — a culture's ancestry is a graph by nature |

**Deferred (Rule-of-Three near-miss — do NOT pre-enable):** collections, storage-locations (`emplacements`), references, organization. Each is plausible but not yet thrice-demanded; enable later by declaring the gate, no kernel change. **Excluded by shape:** grid modules (microplate = a row/column plate grid, a `PlateViewer` view per LOCAL-0021, **not** a node-edge graph). The **capability** stays platform-wide/open — any module *can* opt in by declaring it; only these 4 *turn it on* in v1.

### 2. The per-module enable gate (a per-module contract, not a platform bet)

A module may enable edges **only if it honours the minimal contract**:

1. a **stable entity id** (the existing `BigInt` id);
2. a **resolvable `ownerId`** via a net-new **`EntityOwnershipResolver`** — a generated `slug → ownerField` map (sibling to the AgDR-0231 morph map) that, given `(entityType, entityId)`, returns the owning user for the CASL + RLS check (§4);
3. a **registry morph-map slug** already present in the AgDR-0231 allow-list (the endpoint type must be a real entity slug, not a free string).

This is a **per-module enable gate** (the module proves it can be a safe edge endpoint), **not** a platform-wide bet that every module already complies. The same both-endpoints check is reused to **retro-close the latent BOPLA gap** ([OWASP API3:2023 — Broken Object Property Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/)) in the favorites/annotation services: today an overlay write authorises only the *acting* side; the edge gate's both-endpoints ability check (§4) is applied there too, so neither endpoint can be referenced without ownership.

### 3. ELN signed-immutability reconciliation (the single hardest constraint)

An edge is an **external overlay row keyed on `(entityType, entityId)`** in the AgDR-0232 super-table — **never** an FK column on, nor an `UPDATE` of, the signed `NotebookEntry`. Therefore **creating or removing a link that touches a SIGNED entry does not mutate the signed record and does not violate immutability** ([LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md); FDA **21 CFR Part 11 §11.10(e)** requires *"use of secure, computer-generated, time-stamped audit trails to independently record … operator entries and actions that create, modify, or delete electronic records"* — the audit trail records the change, the record itself stays intact), **provided**:

- every edge **create/delete** against a signed entry is **journaled in the AuditLog** ([AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)) with **who + when** — *attributable + contemporaneous* per **ALCOA+** (the FDA/EMA data-integrity principles: Attributable, Legible, Contemporaneous, Original, Accurate, + Complete/Consistent/Enduring/Available);
- the **signed content and the at-sign-time state stay reconstructable** (an overlay edge changes neither);
- **hard-delete of the entry stays forbidden** (soft-delete only, [LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)).

This **realizes LOCAL-0011 trip-wire (h)** (`notebook-entry → oos-alert`) via the `(entityType, entityId)` overlay rather than a bespoke `NotebookEntryOosLink` join. The **`CanvasLayout` position** of a signed entry in the `graph` view is **per-user VIEW STATE** (Zustand-persisted, like the LOCAL-0021 per-collection view store) — **freely mutable**, because node coordinates are *not part of the record* (analogous to a window position, not record content); only the **edge set** is the overlay data, and it is journaled.

### 4. Visibility — app-side owner-scoping, both endpoints

Edges are **owner-scoped by default** ([AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md)): reads are scoped **app-side** by an explicit `where: { ownerId, deletedAt: null }` predicate in the service (no Postgres row-level-security policy exists on the super-table — AgDR-0135's RLS is the target stack, not yet applied here; the app-level predicate + the §2 `EntityOwnershipResolver` are the enforcement today). **Edge create runs a both-endpoints ownership check** — the actor must own *both* the source and the target entity (resolved per endpoint via the `EntityOwnershipResolver`) before the edge is written. This is the same check §2 back-ports to favorites/annotation.

### 5. OLS lab edge-type vocabulary (allow-list, drawn from the morph-map slug space)

A closed, generated allow-list (the same discipline as the AgDR-0231 entity slug allow-list — an edge **type** is validated by membership, not free string):

`relates-to`, `derived-from`, `cites`, `parent-of`, `duplicates` — plus the lab specifics: `notebook-entry->sop`, `notebook-entry->oos-alert` (LOCAL-0011 trip-wire h), `strain->phylogeny-node`, `project-milestone->experiment` (dependency).

### 6. Binding the `graph` view

Per [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md), the graph/canvas view is registered as a **custom view** — `registerView('graph', …)` + declared on each enabled module's `collection.customViews` — exactly the open-registry path the microplate-plate / phylogeny-tree precedent established (the dispatcher never changes when a view is added). A **mandatory, accessible Table fallback** is required: every `graph`-enabled collection also declares `table` so the same edge/entity data is reachable as rows (WCAG — the graph is an enhancement, never the only path to the data).

### 7. Relationship to the extended catalogue

This **extends** [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (the `graph`/canvas view joins the view catalogue) and [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) (it is the next registered custom view after plate/tree) — both are **referenced, not rewritten** here; this LOCAL only adds the OLS wiring on top of them.

## Consequences

- **New (OLS):** an `entity-link` backend module (the AgDR-0232 super-table service over the canonical slug); the `EntityOwnershipResolver` (`slug → ownerField`, generated sibling to the morph map); the `graph` registered custom view + a `CanvasLayout` per-user view store; the lab edge-type allow-list. The 4 v1 modules declare the enable gate + `customViews: ['graph']`.
- **Migration (rewrite-over, build-phase):** the both-endpoints ability check is applied to the favorites/annotation overlay writes (retro-closing the BOPLA gap); no other module changes.
- **Reversible — two-way (per AgDR-0233):** enabling a module's edges/view is a **capability flag** (opt-in via the gate, opt-out by removing the declaration); the storage migrates to the AgDR-0232 super-table per that kernel's own trip-wire if ever needed. No data-shape lock-in.
- **Docs same commit** ([AgDR-0147](../AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)): `module-creation-guide.md` (how a module enables edges via the gate), `reference/modules.md` (the lab edge-type vocabulary + the deferred cluster). `GOVERNANCE-INDEX.md` regenerates from this frontmatter (`pnpm fitness:*`), not hand-edited.

## Baseline & Deviations

**Baseline:** AgDR-0232 (the paved-road entity-link + `graph` kernel this LOCAL applies) over [FDA 21 CFR Part 11 §11.10(e)](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11) (the ERES audit-trail requirement the ELN reconciliation rests on) — **Accessed:** 2026-06-10
**Archived:** https://web.archive.org/web/20260610000000/https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Capability rollout | AgDR-0232: the entity-link capability is platform-wide and opt-in (any module may declare it) | OLS turns it on in v1 for **only 4 modules** behind a per-module enable gate; defers a 4-module near-miss cluster; excludes grid modules | Rule-of-Three restraint (LOCAL-0021 / LOCAL-0008 precedent) — enable where the edge need is thrice-real, not speculatively everywhere |
| Edge storage on regulated records | 21 CFR Part 11: any modification of an electronic record must be audit-trailed | OLS keys edges as an **external `(entityType, entityId)` overlay**, never an FK/UPDATE on the signed `NotebookEntry`, and journals every edge create/delete in the AuditLog | An overlay edge does not modify the signed record at all (immutability preserved), while the AuditLog still satisfies §11.10(e) attributable + contemporaneous — stronger than an in-record edit |
| Graph as sole surface | (graph-view tooling typically ships the canvas as the primary surface) | OLS mandates an accessible **Table fallback** alongside every `graph` view | The graph is an enhancement; the data must stay reachable as rows (WCAG), per the LOCAL-0021 view-registry discipline |

## Artifacts

- This AgDR (the OLS application of the AgDR-0232 kernel — the v1 module set + enable gate + lab edge vocabulary + ELN reconciliation)
- [FDA 21 CFR Part 11 §11.10 — Controls for closed systems (e-records / e-signatures)](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11) — standards-body — §11.10(e) audit-trail basis for the signed-immutability reconciliation
- [FDA — Data Integrity and Compliance With Drug CGMP (ALCOA+ guidance)](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/data-integrity-and-compliance-drug-cgmp-questions-and-answers) — standards-body — the Attributable / Contemporaneous (ALCOA+) principles the edge journaling honours
- [OWASP API3:2023 — Broken Object Property Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/) — standards-body — the both-endpoints check that the edge gate retro-closes in favorites/annotation
- [W3C — Web Annotation Data Model](https://www.w3.org/TR/annotation-model/) — standards-body — the `(entityType, entityId)` overlay form (one target) extended to two endpoints for an edge
- Companion LOCALs: [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (the overlay family edges extend to two endpoints + the BOPLA back-port), [LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) (ELN immutability + trip-wire h this realizes), [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) (the custom-view registry the `graph` view joins), [LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md) (the audit overlay keyed `(entityType, entityId)`), [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) (the generic/application division)
- Internal substrate: [AgDR-0231](../AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md) (the canonical slug both endpoints key on), [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (the view catalogue `graph` joins), [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL + RLS edge visibility), [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (the AuditLog edge changes are journaled in), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (the LOCAL override mechanism). Applies the paved kernel **AgDR-0232**; reversibility classed per **AgDR-0233**.
