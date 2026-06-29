---
id: AgDR-0225
timestamp: 2026-06-06T13:00:00Z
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
tier: 3
verification_checklist: fragments/checklists/product-crud-lifecycle-base-service-and-history-projection.md
---

# Product CRUD-lifecycle as a shared capability — one base service (soft-delete / restore / batch over a query client-extension) + history as a read-model projection over the audit log

> In the context of KIND-classified products ([AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md)) that each re-implement delete/restore/batch while per-entity history goes unbuilt atop an existing audit log, I decided product CRUD-lifecycle is a capability derived from kind — one base service over an ORM query-extension for soft-delete/restore/batch, and history as a read-model projection of the audit log — accepting a one-time per-module migration.

## Context

- [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) makes KIND a first-class axis: a **PRODUCT** owns a domain write-model. But the taxonomy stops at gating / placement / icon / layout — it does **not** say products **share a CRUD-lifecycle**. In practice each product re-implements soft-delete (a repeated `deletedAt` column + a `where: { deletedAt: null }` filter), `restore`, and bulk-delete; and a per-entity **history** is typically never built, even though the system already keeps an append-only audit log of every mutation. The registry's open/closed promise (a feature = a declaration, not copy-paste) therefore **breaks at the data layer**.
- The constituent pieces are all boring incumbents, each a named pattern — this is an assembly of standard adoptions, not an invention:
  - **Soft-delete via an ORM query-extension over all models.** Prisma documents the `query` client-extension component for exactly this: *"Use `$allModels` and `$allOperations` to extend all operations in all models of your schema"* — the supported successor to the older `$use` middleware.
  - **A shared base service = GoF Template Method** over the service-layer pattern ([AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md)): a parent fixes the lifecycle skeleton, a subclass overrides only the per-resource hooks.
  - **History = a CQRS read-model projection** over the audit log ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) family). [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) §3 already states that aggregate/system surfaces *project the command/audit log* and are reached by a role accessor — history is the canonical example, not a new construct.
- This AgDR defines only the **generic pattern + per-kind treatment**. Which concrete surfaces are products, and how the per-entity history panel binds into a given consumer's entity-overlay UI, are the **consumer's own `AgDR-LOCAL`** (the same division as AgDR-0224 ↔ its consumer-LOCAL classification).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — One shared base CRUD-lifecycle service over a query client-extension + history as an audit-log projection, derived from `kind: product` (chosen)** | Open/closed parity at the data layer (a product gets lifecycle + history as config); uniform soft-delete with one extension; history reuses the log already kept; every piece a boring named pattern (Prisma extensions / Template Method / CQRS read-model); composes with AgDR-0224 kinds | One base abstraction + one query extension + a one-time per-module migration |
| B — Each product hand-rolls delete / restore / batch; history bespoke per module (status quo) | Nothing to add | Copy-paste at the data layer; bulk-delete coverage stays partial; history never ships; contradicts the registry's open/closed promise |
| C — Uniform soft-delete via ORM middleware (`$use`) | Familiar | Middleware is the **legacy** interception API (superseded by client extensions); global + order-sensitive; harder to scope per-call than an extension with an explicit escape hatch |
| D — Adopt a generic CRUD framework (auto-controller libraries) | Batteries included | A heavy dependency that owns the controller surface + query parsing; fights the flat-feature-module shape (AgDR-0067) and OpenAPI/contract codegen; over-engineered for soft-delete + batch |
| E — A per-entity history / revision table per product | FK integrity per entity | Duplicates the audit log that already stores every mutation; risks divergence; contradicts AgDR-0224 (history = read-model projection that owns no domain) |

## Decision

Chosen: **Option A**, because it makes product CRUD-lifecycle a capability **derived from KIND** — the same open/closed contract AgDR-0224 already applies to gating and placement — instead of per-module data-layer copy-paste, and because history is a projection of a log the system already keeps, not a green-field write-model. Every constituent is a boring incumbent pattern. 0 innovation tokens.

### 1. Base CRUD-lifecycle service (Template Method)

A shared abstract base service that a product service extends, providing **owner-scoped** `softDelete(id, owner)`, `restore(id, owner)`, `batchDelete(ids, owner)`, `batchRestore(ids, owner)` — each returning an affected-count. It is a **thin parent** (GoF Template Method over [AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md)): a product needing bespoke cascade or validation overrides the hook, never the whole method. This is the pattern's canonical artefact (the consumer pins it).

### 2. Uniform soft-delete via a query client-extension

A `query`-component client-extension over **all models** rewrites `delete` / `deleteMany` to set the convention tombstone column and injects the `not-deleted` predicate into reads by default, guarded by a **column-presence check** (models without the column are untouched) and an **explicit hard-delete / purge escape hatch**. Soft is the default; genuine purge stays possible. This removes the repeated per-service filter. Per the baseline, `$allModels` / `$allOperations` is the supported cross-model mechanism (the deviation from Prisma's per-model examples is the all-models guard — see Baseline).

### 3. Batch endpoints convention

Each product resource exposes `DELETE /{resource}/batch` and a restore counterpart from the shared base (a base controller or route mixin), validated by ONE shared ids DTO. With the route present, the generic selection / bulk-action UI binds to it **by default** — bulk lifecycle stops being per-module wiring. Destructive bulk actions are confirm-gated; per-action limits are validated at action time, never by capping the shared selection.

### 4. History = read-model projection over the audit log

History is a surface that **projects** the existing audit log keyed on `(entityType, entityId)`, owning **no** write-model (deletion test: delete every product and history has nothing of its own). It is treated as a CROSS-CUTTING / aggregate surface per [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) — **both** surfaces:

- **per-entity** (attach): a history panel reachable on any entity, served by a `history?entityType=&entityId=` projection of the log — zero per-module wiring;
- **aggregate** (destination): an optional "all activity" view (e.g. an [AgDR-0207](AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) FEED), reached by a **role accessor**, never a hardcoded surface id (AgDR-0224 §3 guardrail). **Its placement is the consumer's shell concern** — a consumer that already owns a separate undo/redo+version "History" surface SHOULD name this the **Activity / audit-trail** view to avoid the collision, and MUST honour its own utility-area rules (it need not be a utility-cluster feed).

No new history table (rejecting Option E): the audit log is the store.

**Projection prerequisite — the log must be entity-grained.** An audit log written only by an **HTTP-request interceptor** is keyed on the route (`targetType` = route segment, `targetId` = the URL `:id`) and misses mutations with no path id (batch ops, creates) — it is **not** projectable per `(entityType, entityId)`. So the **mutation layer records the canonical `(entityType, entityId)`**: the base service emits the audit entry with `targetType = <entityType>` + `targetId = <id>` on create / update / soft-delete / restore / batch (the entity-grained complement to any request-grained logging). This is a **correctness prerequisite** of the history projection, not an optimisation.

### 5. Derivation from KIND

The base service + batch endpoints + history panel apply to `kind: product` surfaces **by derivation** (mirroring how AgDR-0224 derives gating from kind). A product opts **out** by not extending the base (e.g. an append-only / immutable-log module). No new per-module boolean beyond `kind`.

## Consequences

- A consumer gains a shared base CRUD-lifecycle service + a single soft-delete query-extension + a shared batch DTO/route + a history projection surface (per-entity panel + aggregate feed). Adding a product gets all of it by extending the base — open/closed at the data layer.
- A bounded, one-time migration: product services extend the base; bespoke per-module `batchDelete` and scattered `deletedAt` filters are removed. No registry rewrite.
- **Reversible:** the base is opt-in by `extends`; the query-extension has a column-presence guard + hard-delete escape hatch; the history surface is additive (no write-model).
- The data layer now honours the same "core never names a surface" / open-closed contract the registry already claims for UI surfaces (AgDR-0224).
- **Consumer concern:** which surfaces are products, and how the per-entity history panel binds into the consumer's entity-overlay UI, are recorded in the consumer's `AgDR-LOCAL` (this paved-road AgDR defines only the pattern + per-kind treatment).

## Baseline & Deviations

**Baseline:** [Prisma ORM — Client extensions (`query` component)](https://www.prisma.io/docs/orm/prisma-client/client-extensions/query) + [Martin Fowler — CQRS (read model projects events)](https://martinfowler.com/bliki/CQRS.html) — **Accessed:** 2026-06-06
**Archived:** https://web.archive.org/web/20260606000000/https://www.prisma.io/docs/orm/prisma-client/client-extensions/query
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Soft-delete scope | Prisma examples extend operations **per model** | One extension over **`$allModels`** with a **column-presence guard** | Many models share one tombstone convention; per-model wiring re-creates the duplication this pattern removes — `$allModels`/`$allOperations` is Prisma's own all-models mechanism |
| Delete semantics | ORM `delete` hard-deletes the row | `delete`/`deleteMany` rewritten to a tombstone update, with an explicit hard-delete escape hatch | Soft-delete is the default so cross-cutting overlays/refs survive against tombstoned rows; genuine purge stays available |
| History storage | A revision / history table per entity (Option E) | **No new table** — project the existing append-only audit log | The log already records every mutation; a parallel table duplicates and risks divergence; AgDR-0224 mandates history = read-model projection |
| CRUD assembly | A generic auto-controller CRUD framework (Option D) | A **thin abstract Template-Method base service** | Keeps flat feature modules (AgDR-0067) + contract codegen intact; no framework owning the controller surface |

## Artifacts

- This AgDR
- [Prisma ORM — Client extensions: `query` component](https://www.prisma.io/docs/orm/prisma-client/client-extensions/query) — vendor-docs — `$allModels` / `$allOperations` cross-model query override (the soft-delete substrate; the successor to `$use` middleware)
- [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html) — independent-press — read model projects the write side's events (history = projection, owns no domain)
- [Refactoring Guru — Template Method (GoF)](https://refactoring.guru/design-patterns/template-method) — independent-press — the base-service shape (fixed skeleton + overridable hooks)
- [Prisma — official Client-extension examples (`model-filters`, `audit-log-context`)](https://github.com/prisma/prisma-client-extensions) — community-repo — the `query`/`model-filters` extension building blocks the uniform soft-delete read-filter is composed from
- Related paved-road AgDRs: [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) (the KIND taxonomy this derives lifecycle from), [AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) (service layer the base refines), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (the audit log history projects), [AgDR-0207](AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (the FEED layout for the aggregate view), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) (the verification model)
