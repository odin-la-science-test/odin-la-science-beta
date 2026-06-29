---
id: AgDR-LOCAL-0032
timestamp: 2026-06-06T13:10:00Z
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
user_validated_date: 2026-06-06
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/src/common/collection/base-collection.service.ts
governs:
  - apps/api/src/common/collection/**
  - apps/api/src/common/prisma/**
  - apps/api/src/modules/**
  - apps/api/prisma/schema.prisma
  - apps/web/src/components/modules/shared/**
  - apps/web/src/features/activity/**
---

# OLS product CRUD-lifecycle + Audit-trail overlay (internal slug `activity`) — applies AgDR-0225, binding the audit trail as the 6th LOCAL-0008 cross-module overlay over the AuditLog

> In the context of OLS applying the [AgDR-0225](../AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) pattern, facing ~31 products where batch-delete is hand-rolled on only 5 and no per-entity audit trail, I decided products extend the AgDR-0225 base and bind an **Activity view as the 6th [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) overlay** over the `AuditLog` — distinct from [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md) "History" — accepting a per-module migration.

## Context

- [AgDR-0225](../AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) defines the **generic** pattern (a base CRUD-lifecycle service over a Prisma query client-extension + history as a read-model projection of the audit log, derived from the `kind:'product'` axis of [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md)). **This LOCAL is the OLS application** — which surfaces, and how the per-entity history panel binds into OLS's existing cross-module overlay UI — exactly the AgDR-0224 ↔ [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) division.
- **Audit (this session).** `async batchDelete(…)` + `@Delete('batch')` exist on exactly **5 / 45** modules (`archive`, `oos-alert`, `reservation`, `validation`, `cell-count`); the rest carry a frontend comment *"No batch delete: the backend exposes no DELETE /batch route"*. There is **no base service** (`grep -E 'abstract class|BaseService'` over `apps/api/src` → 0); soft-delete (`deletedAt`, 62 occurrences across ~40 models) + `restore` are copy-pasted. There is **no** `history` module / `/history` route, but the hash-chained `AuditLog` ([AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)) already records every mutation.
- **OLS already runs the overlay family.** [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) operates the opaque `(entityType, entityId)` overlay for 5 siblings (annotation = commenting, signet/favorite = bookmarking, collection = classifying, archive = read-later) via one `EntityActionsBar` on every detail panel. **History is the missing 6th member** (W3C *describing* / auditing motivation) — a projection of the audit log, not a new write-model. The frontend is already generic: the [LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md) selection bar + `handleBatchDelete` only lack a backend to call.
- **The kind axis bounds it.** [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) classifies ~31 surfaces `kind:'product'`; lifecycle applies to products. `system` / `cross-cutting` / `shared-service` own no write-model to batch-delete.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — OLS product services extend the AgDR-0225 base; History bound as the 6th LOCAL-0008 overlay over the AuditLog (chosen)** | Applies the paved-road pattern verbatim; reuses the overlay family + the audit log OLS already operate; uniform across products as config (LOCAL-0004 open/closed); zero-per-module history via the LOCAL-0008 morph map (trip-wire a) | One-time per-module migration; the 5 bespoke `batchDelete` rewritten onto the base |
| B — Keep hand-rolling batch-delete per module; build history bespoke per module (status quo) | Nothing to change | 5/45 coverage, copy-paste, history never ships; contradicts AgDR-0225 + LOCAL-0004/0008 |
| C — A standalone OLS `history` product surface with its own table | Self-contained | Duplicates the AuditLog; makes history a gated product (wrong kind per LOCAL-0030); ignores the existing overlay family — the AgDR-0225 Option E anti-pattern, OLS-scoped |

## Decision

Chosen: **Option A** — OLS applies [AgDR-0225](../AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) onto its `kind:'product'` surfaces and binds History into the [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) overlay family, **because** the generic pattern already fits OLS's substrate (the AuditLog, the `EntityActionsBar`, the LOCAL-0025 selection bar) — the only OLS work is the classification + the UI binding, not a new mechanism.

### 1. Backend base service + soft-delete extension (the AgDR-0225 artefacts, OLS paths)

`apps/api/src/common/collection/base-collection.service.ts` (the AgDR-0225 base) + the soft-delete client-extension in `apps/api/src/common/prisma/`. OLS `kind:'product'` services **extend** the base; the bespoke `batchDelete` on the 5 current modules and the scattered per-service `deletedAt` filters are **deleted** (rewrite-over, build-phase). The base service is the verification-pinned artefact.

### 2. Batch endpoints → the LOCAL-0025 selection bar, by default

OLS product controllers expose `DELETE /{resource}/batch` + `POST /{resource}/batch/restore` (shared `BatchIdsDto`, Zod [AgDR-0065](../AgDR-0065-zod-as-validation-library.md)). With the route present, the generic [LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md) selection bar wires `onBatchDelete` for products **by default**, confirm-gated (`variant:'destructive'`); per-action limits validated at action time (LOCAL-0025 §3), never by capping the shared selection.

### 3. Audit trail (internal slug `activity`) as the 6th LOCAL-0008 overlay

An **`activity`** surface, `kind:'cross-cutting'` ([LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md)), projecting the immutable `AuditLog` ([AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)) keyed on `(entityType, entityId)` — **no new table**. It is the **who-did-what audit trail**, **NOT** the [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md) "History" (the user-undoable command-log / version browser): AgDR-0197 §6 already holds the audit log distinct from the undo log, and [LOCAL-0031](AgDR-LOCAL-0031-utility-area-composition-cluster-account-manage-notification-flyout.md) §3 reserves "History" for that IDE-tier browser. **Display label: "Audit trail"** (FR "Journal d'audit"); the internal surface slug + backend route stay `activity` (internal ≠ display label, per the [LOCAL-0031](AgDR-LOCAL-0031-utility-area-composition-cluster-account-manage-notification-flyout.md) Account/profile precedent). It was first labelled "Activity" to separate it from AgDR-0197 "History" — but review found "Activity" was **already taken** by the shell: the [LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) "Activity Bar"/"Activity Panel" regions **and** the bottom-panel session log (itself renamed **"Output"**, VS Code Panel vocabulary). One visible label across two unrelated surfaces violates the [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) §3 one-identifier-per-concern (de-overload) rule, so the label was **renamed to "Audit trail"** (rewrite-over, build-phase) — the honest, externally-sourced term of art (Atlassian/GitHub/NIST audit-log docs). "History" stays reserved for the AgDR-0197 undo/redo browser; the icon is a non-clock audit glyph (lucide `ShieldCheck`), the clock reserved for AgDR-0197. Wiring is by derivation from the entityType slug (a dedicated `activity` field on the collection page, defaulting on for products, opt-out `activity: false`) — **not** piggybacked on the annotations overlay.

- **per-entity (the surface):** an **Audit trail panel** (internal slug `activity`) placed **by source** — on the entity's detail view via the [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) `EntityActionsBar` (the *describing*/auditing motivation), reachable on **any** entity with **zero per-module wiring** (a module declaring its `entityType` slug gets it free, LOCAL-0008 trip-wire a). Served by `GET /activity?entityType=&entityId=`.
- **aggregate (NOT a cluster feed):** any "all my activity" view is an ordinary by-source / IDE-tier surface — **never** a utility-cluster feed reached by a role accessor: [LOCAL-0031](AgDR-LOCAL-0031-utility-area-composition-cluster-account-manage-notification-flyout.md) §3 explicitly rejects history/activity as a cluster member (the cluster's only feed is notifications). The per-entity Activity panel is the primary deliverable; an aggregate is deferred to where AgDR-0197's IDE Timeline lives.

**Audit-write reconciliation (prerequisite — verified against the code).** The current [`AuditLogInterceptor`](../../../apps/api/src/common/interceptors/audit-log.interceptor.ts) records the audit log at **HTTP-request grain**: `targetType` = the **plural route segment** (`"reservations"`), `targetId` = `params.id`, and mutations without an `:id` (batch ops, creates) carry **no** `targetId`. That is **not** projectable onto the LOCAL-0008 morph slug (`"reservation"`, singular) keyed `(entityType, entityId)`. So the History projection requires the **mutation layer to record the canonical `(entityType, entityId)`**: the `BaseCollectionService` (§1) emits an `AuditService.record` with `targetType = <entityType slug>` + `targetId = <id>` on create / update / softDelete / restore / batch (the entity-grained complement to the request-grained interceptor). `GET /history?entityType=&entityId=` then filters on those canonical columns. Build-phase (zero prod users) means no backfill of historic rows is needed. **This is a correctness prerequisite, not an optimisation** — without it History returns empty/wrong rows.

**Frontend twin + enforcement ([AgDR-0231](../AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md)).** The same plural-vs-singular divergence also occurs on the **read** path when an overlay page-config passes a plural `moduleKey` as the query `entityType`; AgDR-0231 fixes it by deriving the slug from the registry (LOCAL-0008) and a build-time parity guard. And the entity-grained write above is required of **every** `kind:'product'` service: a product that reinvents `delete` / `restore` / `batch` without extending `BaseCollectionService` (audited: `oos-alert`, `validation`, `cell-count`) drops the per-item `(entityType, entityId)` row and is migrated to the base; a fitness lint flags future non-extending products.

**Coordination (executed neighbours).** [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md) owns **History** = the command-log undo/redo + (deferred) version browser, IDE-tier per [LOCAL-0031](AgDR-LOCAL-0031-utility-area-composition-cluster-account-manage-notification-flyout.md) §3. This **Activity** overlay is the AgDR-0136 audit projection (immutable who-did-what, not user-undoable) — AgDR-0197 §6 already declares the two distinct. They do **not** merge, do **not** share the name "History", and Activity is **not** placed in the utility cluster.

### 4. Scope boundaries (explicit non-goals)

- **Compare is already uniform** — default-on wherever a `cardConfig` exists (audit: only **8** explicit `showCompare:false` opt-outs, not "disabled everywhere"). Its sole residual — migrating the imperative `showCompare` prop to a declared `category:'selection'` action — is **[LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md)'s** open migration, not duplicated here.
- **Archive is already the LOCAL-0008 overlay** (`ArchiveEntry` snapshot via `EntityActionsBar`). The recoverable **trash** (`deletedAt` + restore) it is conflated with is exactly what §1 unifies.

### 5. Derivation from `kind`

Base service + batch routes + history panel apply to `kind:'product'` **by derivation** (LOCAL-0030), no new per-module boolean. A product opts out by not extending the base.

## Consequences

- **New (OLS):** the AgDR-0225 base service + soft-delete extension under `apps/api/src/common/`; a shared `BatchIdsDto`; the `activity` overlay (backend projection over `AuditLog` + an Audit trail panel in `EntityActionsBar`, placed by source — **no** utility-cluster feed, per LOCAL-0031 §3).
- **Migration (rewrite-over, build-phase):** product services extend the base; the 5 bespoke `batchDelete` + scattered `deletedAt` filters are deleted. Bounded — one field of work per service, no registry rewrite.
- **Reversible:** base opt-in by `extends`; the extension has a hard-delete escape hatch + column-presence guard; the history overlay is additive (no write-model).
- **Docs same commit** ([AgDR-0147](../AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)): `module-creation-guide.md` (products extend the base + get batch/history free), `reference/modules.md` (history `entityType` motivation), `apps/web/CONVENTIONS.md`. `GOVERNANCE-INDEX.md` + `VERIFICATION-CATALOGUE.md` regenerate from this file's frontmatter (`pnpm fitness:*`), not hand-edited.

## Baseline & Deviations

**Baseline:** [AgDR-0225](../AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) (the paved-road pattern this applies) over [W3C Web Annotation Data Model](https://www.w3.org/TR/annotation-model/) (the LOCAL-0008 motivation taxonomy History joins) — **Accessed:** 2026-06-06
**Archived:** https://web.archive.org/web/20260606000000/https://www.w3.org/TR/annotation-model/
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| History as overlay | AgDR-0225: history is a cross-cutting projection (generic) | Bind it specifically into the **existing LOCAL-0008 `EntityActionsBar` family** as the 6th motivation | OLS already operates 5 siblings on one bar + one morph map; a standalone surface would duplicate the affordance |
| W3C motivation | W3C enumerates ~13 motivations incl. `describing` | OLS adds History as a dedicated overlay for the *describing/auditing* slot, projecting the AuditLog (not a free-text body) | Matches LOCAL-0008's per-motivation-table shape; the body is the structured audit row, not W3C JSON-LD |
| Soft-delete scope | Prisma examples extend per model | One extension over `$allModels` with a column-presence guard (per AgDR-0225) | 40 OLS models share the `deletedAt` convention; per-model wiring re-creates the duplication |

## Artifacts

- This AgDR (the OLS application — **executed**, PO-validated by Gabriel Mille, 2026-06-06)
- [AgDR-0225](../AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) — the paved-road pattern this AgDR applies (generic base service + soft-delete extension + history-as-audit-projection)
- [W3C — Web Annotation Data Model](https://www.w3.org/TR/annotation-model/) — standards-body — the motivation taxonomy (`describing`) History occupies in the LOCAL-0008 family
- [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html) — independent-press — history = read-model projection over the write side (owns no domain)
- [Prisma ORM — Client extensions: `query`](https://www.prisma.io/docs/orm/prisma-client/client-extensions/query) — vendor-docs — the `$allModels` soft-delete substrate OLS adopts
- [Refactoring Guru — Template Method (GoF)](https://refactoring.guru/design-patterns/template-method) — independent-press — the base-service shape
- Companion LOCALs: [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (open/closed registry), [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (the overlay family History joins), [LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) (the ad-hoc→capability precedent), [LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md) (the selection bar this gives a backend; compare residual), [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) (`kind:'product'` derivation + role-accessor guardrail), [LOCAL-0031](AgDR-LOCAL-0031-utility-area-composition-cluster-account-manage-notification-flyout.md) (utility cluster — Activity is **not** a cluster feed; History stays an IDE view)
- Internal substrate: [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (the AuditLog this Activity overlay projects), [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md) (**History** = undo/redo + version browser — a different surface, kept distinct), [AgDR-0067](../AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) (service layer), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (the LOCAL override mechanism)