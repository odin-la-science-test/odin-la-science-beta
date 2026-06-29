---
id: AgDR-LOCAL-0021
timestamp: 2026-05-29T15:00:00Z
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
user_validated_date: 2026-06-16
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/module-registry/types.ts
governs:
  - apps/web/src/components/modules/**
  - apps/web/src/features/*/page.tsx
---

# Collection-system capability on `ModuleDefinition` — unified view catalogue + headless data layer over the query SPI

> In the context of OLS data modules whose 0207 view-modes were wired ad-hoc with no contract, I decided to make the collection a declared `ModuleDefinition` capability — an open view registry + a headless TanStack data layer over the query SPI + per-(user, collection) persistence — accepting a one-time per-feature migration.

## Context

- [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) decided the 6-view catalogue (Table, Cards, Calendar, Timeline, Kanban, Gantt) + a shared `ViewToggleLayout` + per-(user, collection) persistence. [AgDR-0209](../AgDR-0209-tanstack-table-via-shadcn-data-table-as-canonical-table-engine.md) gave the headless table engine (TanStack Table). Both are decided.
- **But the implementation diverges from both** (verified against the code — see [`docs/architecture/module-system.md`](../../architecture/module-system.md)): the 6 view *components* exist, but they are **wired ad-hoc per feature** (`features/<mod>/page.tsx` + per-feature state), `ViewToggleLayout` is only a presentational toggle bar (no dispatch, no config, no persistence), `collection-layout.tsx` carries its own hardcoded `viewMode === 'cards'` dispatch, and the filter/sort/paginate state is per-page.
- This breaks the open/closed contract of [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md): every other shell surface is a **declared capability** on `ModuleDefinition` (search, commands, panels, widgets, `notificationProvider`, `guestAccess`) consumed via a registry getter — but **views are not**. It also fails to compose with the inter-module SPI ([AgDR-LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md)) and the dual shell ([AgDR-LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md)).
- The authoritative pattern (verified web): a **headless data layer** feeding **pluggable view renderers** via an **open/closed registry** ([Martin Fowler — Headless Component](https://martinfowler.com/articles/headless-component.html); [Modularizing React Apps](https://martinfowler.com/articles/modularizing-react-apps.html); [TanStack Table](https://github.com/tanstack/table)).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`collection` capability on `ModuleDefinition` + headless data layer + dispatcher + view registry (chosen)** | Consistent with LOCAL-0004's open/closed contract (views become a declared capability like search/widgets); composes with the SPI (LOCAL-0012) + dual shell (LOCAL-0005); headless data written once (Fowler/TanStack); satisfies 0207's `ViewToggleLayout` + persistence intent | One-time per-feature migration; a new contract field + registry getter + dispatcher |
| Keep ad-hoc per feature (status quo) | Nothing to change | The gap above — duplication, no contract, doesn't compose; adding a collection = copy-paste |
| Standalone view-registry not on the contract | Quick | Diverges from LOCAL-0004 (capabilities live on `ModuleDefinition`, consumed via the registry) — the near-miss this thread caught |

## Decision

Add a **`collection` capability** to the `ModuleDefinition` contract, **because** it makes the collection a first-class, declared module capability — exactly how every other shell surface already works (LOCAL-0004 open/closed) — instead of ad-hoc per-feature wiring, and it lets the 6-view catalogue (0207) + the headless engine (0209) compose with the SPI (LOCAL-0012) and both shells (LOCAL-0005). 0 innovation tokens — Fowler headless-component + TanStack headless + open/closed registry are established.

### 1. The `collection` field (the declared capability on `ModuleDefinition`)

```ts
// ModuleDefinition (extends the LOCAL-0004 contract)
collection?: {
  views: ViewType[];                                     // applicable subset of the standard 0207 catalogue
  customViews?: string[];                                 // module-specific view ids registered in the open registry
  kanban?: { statusField: string; statuses?: string[] }; // group field + the ordered column set
  calendar?: { dateField: string };
  timeline?: { startField: string; endField: string };
  gantt?: { startField: string; endField: string };
  editable?: {                                            // §3 — per-field in-view editing (applies AgDR-0202)
    fields: Record<string, {
      kind: 'text' | 'number' | 'select' | 'date' | 'checkbox' | 'textarea' | 'tags' | 'color';
      options?: { value: string; label: string }[];       // for kind: 'select'
      readOnly?: (item: unknown) => boolean;              // per-record gate (e.g. ELN SIGNED → true)
    }>;
  };
};
```

`ViewType` is the **standard** 0207 catalogue (`'table' | 'cards' | 'calendar' | 'timeline' | 'kanban' | 'gantt'`); `customViews` lists **module-specific view ids** registered in the open registry (§2) — the catalogue is a standard set, not a ceiling (AgDR-0207 Decision §7 / trip-wire a). The mapping objects name the row fields each rich view reads (status enum per AgDR-0204; date / start-end fields). The view *data* (columns, `cardConfig`, the query SPI over the orval client AgDR-0080) stays where the data lives — the page / `createCollectionPage` config; this field is the **shell-level declaration** (consumed for governance + flattened into the renderers' field map by the page factory).

### 2. The pieces (`src/components/modules/views/` + `src/stores/`)

- **Open view registry** — `registry.ts`: a **string-keyed** `Map<string, ViewEntry>` (`ViewEntry = { renderer; labelKey; fallbackLabel; icon? }`), the 6 standard views pre-registered. `registerView(id, entry)` adds a **module-specific custom view**; `getViewRenderer(id)` resolves any id (table fallback). The dispatcher **never changes** when a view is added — the open/closed registry mandated by AgDR-0207 Decision §7 (NOT a closed `Record<ViewType, …>` map, which would re-close the catalogue). It lives outside the barrel so the dispatcher imports it without a dependency-cruiser cycle ([AgDR-0023](../AgDR-0023-dependency-boundary-enforcement-eslint-plugin-boundaries-and-dependency-cruiser.md)).
- **`CollectionView` dispatcher** — reads the active view id (string), looks up the registry, renders the matching renderer. **Absorbs the hardcoded `viewMode === 'cards'` branch** that lived in `collection-layout.tsx`.
- **Six generic renderers** — Table, Cards (reuse `DataTable` / `DataCardGrid`), Kanban, Gantt, Timeline, Calendar (generalised from the former projects/reservation feature-local versions). Each conforms to `ViewRendererProps<T>` — the headless items + columns / `cardConfig` + the flattened field map. Rich views receive the full sorted set (they paginate by their own grouping); table/cards get the paginated page. A **custom-view renderer** also conforms to `ViewRendererProps<T>` but may self-source its data (e.g. the microplate plate view reads `plateId` from the route).
- **Multi-view toggle** — `CollectionViewToggle` renders a segmented control over the module's declared `views` **+ `customViews`** in the context bar (labels/icons from the registry) and writes the chosen view id to the per-collection store. Non-collection modules keep the binary table/cards toggle.
- **Persistence** — `useCollectionViewStore` (Zustand, [AgDR-0050](../AgDR-0050-zustand-as-client-state-library.md)): `Record<collectionKey, string>` (the string view id, standard or custom), localStorage-persisted, per (user, collection) — per 0207.
- **Page-factory wiring** — `createCollectionPage` / `createDrilldownPage` thread the declared `collection` into `CollectionLayout` props so the shell (Classic and IDE, LOCAL-0005) reads collections uniformly. The `ModuleDefinition.collection` field is the **governance declaration**; the live render reads the factory config (there is no `registry.getCollection` getter — it was dead code, removed per audit #16).
- **Headless data** — `useCollectionFilters` owns filter/sort/paginate (TanStack, 0209), view-agnostic, over the module query SPI (LOCAL-0012).

### 3. In-view mutation — the unified `onPatch` channel (headless; applies [AgDR-0202](../AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md))

A view **owns the interaction, the module owns the mutation**, supplied the headless way (an optional handler → read-only without it). v1 shipped exactly **one** such handler — Kanban drag-and-drop (Trello/Jira/Linear/Asana/Notion): the generic Kanban makes cards draggable between status columns via **@dnd-kit** (already a dep) and calls a declared `onMove(item, newStatus)` on drop, wired `createCollectionPage`/`createDrilldownPage` `useKanbanMove` → `onKanbanMove` → `CollectionLayout` → view. That asymmetry — **one** mutation callback for **six** views — is why calendar/timeline/gantt render read-only and only `projects/experiments` has a live Kanban.

**Generalisation (applies the [AgDR-0202](../AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md) in-view editing contract):** the per-view mutation callbacks collapse onto a single optional **`onPatch?(item, fields: Partial<T>)`** on `ViewRendererProps<T>`, threaded as `onFieldPatch` through the page factories → `CollectionLayout` → views exactly the way `onKanbanMove` already is (the open/closed `CollectionView` dispatcher spreads props to the renderer, so the dispatcher never changes). It is backed per module by the existing `useUpdate*()` mutation — the same `mutateAsync({ id, data })` shape `useInlineAutoSave` already drives in the detail panel. Every gesture becomes one call:

- **Kanban** drag → `onPatch(item, { [statusField]: target })` — `onMove` becomes a thin alias (it is literally a single-field status write today).
- **Calendar** drag → `onPatch(item, { [dateField]: date })`; **Timeline/Gantt** edge-drag → `{ [startField], [endField] }`.
- **Table/cards** in-cell edit → `onPatch(item, { [field]: value })`, rendered by a `kind`-keyed `InlineFieldEditor` over the existing `Inline*` primitives, driven by the new `collection.editable` descriptor (§1). Per the AgDR-0202 routed model, full in-cell editing is grid-first; non-scalar/complex fields route to the detail panel.
- **Graph** edge-create is a **sibling** channel, **not** `onPatch`: it creates an `EntityLink` (relation row) via React Flow `onConnect` — see [AgDR-LOCAL-0037](AgDR-LOCAL-0037-entity-link-graph-view-ols-wiring.md) — and node **position** stays the per-user `CanvasLayout` view-state channel (LOCAL-0037 §3), never an `onPatch`.

**Record-state gate.** The `editable.fields[*].readOnly?(item)` predicate disables in-view editing per record; for the regulated ELN surface it returns `true` unless `status === DRAFT`, and the authoritative immutability guard is **server-side** — see [AgDR-LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) (a generic per-field PATCH is exactly the back-door its trip-wire (a) names). In-view edits are owner-scoped (AgDR-0135 CASL + Postgres-RLS) and journaled (AgDR-0136), identical to the detail-panel PATCH; a status-changing in-view action fires the same reviewer-routing / notification side-effects (LOCAL-0006).

### 3a. Genericity — the patch hook + a contract-bound `defineEditable`; the codegen-derived field map ADOPTED (#490, applies AgDR-0240)

The §3 per-module wiring has two halves with different genericity ceilings. This LOCAL adopts the cheap, fully-generic half now and scopes the rest as a contract-derivation follow-up — grounded in a read of the real orval output (`apps/web/src/api/generated/schemas/update*Dto.ts`, `create-crud-hooks.ts`, `module-api-factory.ts`), not assumed:

- **The patch hook IS generic — and now lives in the factory.** Every product module's update mutation is the uniform `useUpdate` from `createCrudHooks` (`mutate({ id, data })`, optimistic + reversible). So `createCrudHooks` now also returns a ready-made **`useFieldPatch = () => buildFieldPatch(useUpdate())`** — typed with **zero cast** because `TUpdate` is in scope there. A module wires in-view editing with `useFieldPatch: crud.useFieldPatch` (re-exported), not a per-page `buildFieldPatch` wrapper (cell-culture is the reference). Sub-resource/drill-down modules whose update mutation is **not** `{ id, data }` (e.g. notebook entries' `{ entryId, data }`) keep a hand-rolled adapter — the documented exception.

- **The editable descriptor is only PARTIALLY derivable — it stays declared, but is now contract-_bound_.** The orval `update*Dto.ts` interfaces expose the PATCH-able field set + the scalar TS kind (`string`→text, `number`→number, `boolean`→checkbox, `string[]`→tags) and enum **values** (`UpdateNoteDtoColor = { BLUE, … } as const`). Verified against the real generator config — [`apps/web/orval.config.ts`](../../../apps/web/orval.config.ts) is `client: 'react-query'` only, with **no zod target**, so the DTOs ship as TS interfaces with their constraints as erased JSDoc; a runtime factory cannot reflect them. The structural constraints _do_ survive in one runtime-readable artifact: the committed [`apps/api/docs/openapi.json`](../../../apps/api/docs/openapi.json) contract carries `type` / `format: date-time` / `enum` / `maxLength` per property — so that JSON, not the erased TS, is the manifest source if the codegen path is ever taken. Four things still block a _pure_ auto-derive: (i) the TS DTOs are **erased at runtime** — derivation needs a **codegen field-manifest** off `openapi.json`; (ii) enum **labels** have no source in the contract (i18n / per-module); (iii) **date-vs-string** is structural in `openapi.json` but only an ISO-8601 JSDoc in the orval TS, so a TS-only derive cannot see it; (iv) the **`readOnly` / ELN gate** ([LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)) and the deliberate **conservative whitelist** (the rollout is one safe text field per module across ~29 modules, not the full PATCH surface — auto-deriving all would over-expose FK / relation columns) encode domain/safety intent the schema does not carry.

**Decision.** Ship two generic primitives now; **adopt the third in this revision** (the codegen-derived map, #490 — PO-validated 2026-06-16, the deferral trigger met by the move to richer non-hand-authored in-view editing). **(1)** `crud.useFieldPatch` — the patch-hook half, fully generic (above). **(2)** A typed **`defineEditable<TUpdate>(fields)`** helper ([`module-registry/types.ts`](../../../apps/web/src/lib/module-registry/types.ts)) that binds each declared key to `keyof TUpdate` (the module's `Update*Dto` PATCH contract) and defaults `kind` to `'text'` (`true` shorthand). It does **not** auto-derive the field set — *which* fields are editable stays the conservative per-module whitelist + `readOnly` gate (blocker iv), the same authoring axis as `kanban.statusField` / `calendar.dateField` — but it turns a non-PATCH-able field (a typo, a read-only / derived column the endpoint rejects) into a **compile error instead of a silent no-op**, and adopting it across the ~29-module rollout makes `tsc` an audit that every editable field is genuinely PATCH-able. **(3, ADOPTED — #490, applies the paved kernel [AgDR-0240](../AgDR-0240-codegen-derived-default-editable-field-map-from-openapi-contract.md)).** A **codegen-derived default** map (field→kind + enum values off `openapi.json`) a module narrows + overrides. The deferral trigger is now met: the product direction is **richer in-view editing that must NOT be hand-authored per module** (PO-validated 2026-06-16). Per AgDR-0240 the derive takes **scalar PATCH-able fields only** (text/number/date/checkbox/tags + enum values, off `openapi.json`'s `type`/`format`/`enum`) and **excludes FK / relation / object columns by default** — resolving blocker (iv)'s over-exposure — with a **per-field `readOnly` / exclude opt-out** on top; blockers (i)/(iii) (runtime-erased orval TS, date-vs-string) are resolved by reading the contract JSON (the AgDR-0228 codegen-manifest technique, 0 innovation tokens), while (ii) enum **labels** stay i18n-sourced (AgDR-0051) and the ELN / non-DRAFT `readOnly` gate ([LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)) stays authoritative server-side. This swaps the hand-written one-field whitelist for an auto-derived map + explicit opt-out — same authoring axis, far less manual surface. Precedent for the declare-vs-derive axis: [LOCAL-0034](AgDR-LOCAL-0034-module-layout-paradigm-taxonomy.md) inferred the page shape from the factory rather than adding a declared field (minimal-authoring, AgDR-0159).

### 4. Migration (done)

The `collection` capability is declared across **all ~40 collection modules** (table everywhere, cards where a `cardConfig` exists, kanban/calendar/timeline only where the row DTO actually carries the field). **projects** (experiments → table/kanban/gantt with drag-to-move) and **reservation** (→ table/calendar/timeline/kanban) were migrated off their bespoke catalogue-view components, which were **deleted**. The two **domain-specific** visualisations — the microplate **plate-grid** (`PlateViewer`) and the phylogeny **tree** (`TreeViewer`) — which previously bypassed the system with their own `useWellsViewMode` / `useTreeViewMode` stores + hand-injected toggles, are now **registered custom views** (`registerView('microplate-plate', …)` / `registerView('phylogeny-tree', …)`, declared via `collection.customViews`) — exactly the open-registry path AgDR-0207 §7 mandates. Their bespoke stores + toggles were **deleted**. The **calendar** module — the straggler this migration originally missed — was likewise retired off its bespoke `react-big-calendar` surface: it is now a standard collection module (`createCollectionPage`) rendering through the shared `calendar` view (default) + `table`/`cards`, with `react-big-calendar` (and its transitive `moment`/`luxon`/`dayjs`/`globalize` date libraries) removed from the bundle. **No view component remains bespoke and no per-feature view-mode store remains.** (The historical binary `useViewStore` table/cards toggle stays for non-collection modules.)

### 5. Drill-down entity-actions parity + favorite-label contract

`createDrilldownPage` omitted `entityActions` entirely, so drill-down **children** (organization members, microplate wells, budget expenses, notebook entries, project milestones/experiments, …) silently lost the favorites / annotations / signets their top-level collection peers get by default via `createCollectionPage` ([LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) cross-module-uniformity contract). Both factories are thin wrappers over the **same** `CollectionLayout`; a wrapper that renders a child **forwards** the child's props rather than dropping them ([react.dev — Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component)). The omission was an accidental divergence, not a designed boundary.

**Decision:** `createDrilldownPage` carries `entityActions` with the **same shape and default-on semantics** as `createCollectionPage`, forwarded to `CollectionLayout` — drill-down children are favoritable / annotatable / signet-able by default (a drill-down child is, in LOCAL-0008's own words, "a module [that] may expose several entity types", so this is the existing uniformity contract applied consistently, not a new capability). Two guardrails are mandatory:

1. **Morph-map registration ([LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md)).** A child that enables annotations MUST register its **own** `entityType` slug in the generated morph map (e.g. `project-milestone`, `microplate-well`) — it is **not** the parent `moduleKey`, and the slug must exist in the allow-list **before** annotations are switched on, else validation rejects it.
2. **Favorite label/route contract (fixes a live bug).** Stop deriving the favorite label as `String(item.id)` and the route as `/<moduleKey>/<id>` by default. Whenever `favorite` is on, the config MUST supply `getFavoriteLabel(item)` + `getFavoriteRoute(item)` (or a `renderFavoriteAction`). This also fixes the existing mislabel on **top-level** collections (bacteriology et al. currently store favorites labelled with a raw numeric id) and prevents children from minting favorites with a raw id and a possibly-nonexistent route.

**Scope ([LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md)).** `entityActions` is the **detail-panel metadata surface** (favorite / annotate / signet), NOT a Module Action Band action — the two surfaces stay separate per LOCAL-0025's scope boundary.

**Code change required (implementation pending this decision):** add the `entityActions` field to `createDrilldownPage`'s config + forward it to `CollectionLayout` (mirroring `create-collection-page.tsx`); make `getFavoriteLabel`/`getFavoriteRoute` required when `favorite` is on in both factories; register each annotated child's slug in the morph map.

## Consequences

- New `collection` field on `ModuleDefinition` (`src/lib/module-registry/types.ts`) + `src/components/modules/views/` (registry, `CollectionView` dispatcher, 6 renderers, `CollectionViewToggle`) + `useCollectionViewStore` + the `useKanbanMove` → `onKanbanMove` mutation thread through `createCollectionPage` / `createDrilldownPage` / `CollectionLayout`. **§3 generalises this** into the unified `onPatch` / `onFieldPatch` in-view-edit thread + the `collection.editable` field descriptor + a `kind`-keyed `InlineFieldEditor` (applies AgDR-0202); `onMove` is retained as a thin alias of `onPatch(item, { [statusField]: target })`.
- Declaring a view on a module is **config** (`views: [...]` + field mappings), not a per-feature rewrite (open/closed).
- **All** per-feature view-mode stores are **deleted** — the projects/reservation bespoke kanban/gantt/timeline/calendar components (one generic implementation each) AND the microplate/phylogeny domain toggles (now registered custom views, `microplate-plate` / `phylogeny-tree`). The hardcoded `collection-layout.tsx` table/cards branch is gone.
- Reversible: the field is optional; the dispatcher falls back to the table renderer for unregistered views; the binary table/cards path is untouched for non-collection modules.

## Baseline & Deviations

**Baseline:** [Martin Fowler — Headless Component pattern](https://martinfowler.com/articles/headless-component.html) + [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (the 6-view catalogue) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260101000000/https://martinfowler.com/articles/headless-component.html
**SourceTier:** independent-press
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| View configuration | 0207: a shared `ViewToggleLayout` + per-module applicable views | Make it a **declared `ModuleDefinition.collection` capability** consumed via a registry getter | Consistency with LOCAL-0004 open/closed — views become a capability like search/widgets, not ad-hoc wiring |
| Data layer | Fowler: a headless layer between data and views | `useCollectionFilters` over the module **query SPI** (LOCAL-0012), not a direct fetch | Inter-module contract discipline; the headless layer consumes the SPI, written once |
| Per-item mutation | Fowler headless leaves interaction to the consumer | A single declared **`onPatch(item, Partial<T>)`** handler (read-only without it) drives every in-view edit — Kanban drag→status, calendar/gantt drag→date/range, table/cards in-cell edit — applying the AgDR-0202 routed model; graph edge-create is a sibling `onConnect` channel (§3) | One headless field-write channel keeps views read-only-by-default and the module owns the mutation; subsumes the v1 Kanban-only `onMove` instead of growing one bespoke callback per view |

## Artifacts

- This AgDR (the decision — **executed**, PO-validated 2026-05-30; **implemented** — all collection modules migrated; projects/reservation bespoke views deleted; microplate/phylogeny domain views migrated to registered custom views)
- `ModuleDefinition.collection` field (`views` + `customViews`) + `src/components/modules/views/` (open string-keyed registry with `registerView` + `CollectionView` dispatcher + 6 renderers + toggle) + `useCollectionViewStore` (string ids) + the `useKanbanMove`/`onKanbanMove` Kanban mutation thread + the `plate-view.tsx` / `tree-view.tsx` custom renderers
- Companion: [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (the contract this extends), [AgDR-LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) (SPI), [AgDR-LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md) (dual shell), [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (views), [AgDR-0209](../AgDR-0209-tanstack-table-via-shadcn-data-table-as-canonical-table-engine.md) (TanStack), [AgDR-0050](../AgDR-0050-zustand-as-client-state-library.md) (Zustand)

External sources:

- [Martin Fowler — Headless Component: a pattern for composing React UIs](https://martinfowler.com/articles/headless-component.html)
- [Martin Fowler — Modularizing React Applications with Established UI Patterns](https://martinfowler.com/articles/modularizing-react-apps.html)
- [TanStack Table — headless UI for tables/datagrids](https://github.com/tanstack/table)
- [dnd-kit — modern drag-and-drop toolkit for React (sortable across lists = kanban)](https://dndkit.com/)