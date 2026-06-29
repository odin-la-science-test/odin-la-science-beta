---
id: AgDR-0207
timestamp: 2026-05-29T04:00:00Z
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
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md
---

# View-mode toggles for collection modules — canonical view-types catalogue (`Table` + `Cards` defaults, optional `Calendar` / `Timeline` / `Kanban` / `Gantt`) + per-(user, collection) persisted choice via `ViewToggleLayout`

> In the context of multi-collection SaaS facing view-mode UX choice, I decided a 6-view collection catalogue (Notion/Airtable) plus a `Feed` view for aggregator streams (AgDR-0224), exposed through an **open `viewType → renderer` registry** for consumer custom views, with `ViewToggleLayout` + per-(user, collection) persistence, accepting per-module view-config authoring.

## Context

- Any SaaS with collection-typed data (projects, tasks, items, contacts, ...) faces user demand for **multiple visualisations of the same data**: Table for dense scanning, Cards for visual browsing, Calendar for date-anchored items, Timeline/Gantt for time-spans, Kanban for status-flow.
- Industry convergence on the catalogue:
  - **Notion** ([Views, filters, and sorts](https://www.notion.com/help/views-filters-and-sorts)) — 7 view types: Table, Board (Kanban), Timeline, Calendar, List, Gallery, Chart. *"Each database view has its own settings. Settings applied to one database view won't be applied across all other database views automatically."*
  - **Airtable** ([Views overview](https://support.airtable.com/docs/views-overview)) — verbatim: *"grid, form, calendar, gallery, kanban, timeline, list, and gantt"*. *"A given table can have multiple views and multiple view types."*
  - **Linear** — List + Board (Kanban) + Roadmap (Timeline).
  - **Trello, Jira** — Board (Kanban) primary + List secondary.
  - **Coda, Asana, Monday** — convergent catalogues.
- The decision is *which view types to ship out of the box* and *how to share + persist user choices*. Without an explicit AgDR, each consumer module reinvents:
  - Inconsistent view-type taxonomy across modules.
  - Per-user-per-module choice not persisted (every visit defaults).
  - Module-specialised views (e.g. Gantt for projects, Calendar for events) absent from the shared catalogue → reinvention.
- The paved road has `useViewStore` and similar persistence patterns as consumer conventions but no explicit AgDR.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Canonical 6-view catalogue (`Table`, `Cards`, `Calendar`, `Timeline`, `Kanban`, `Gantt`) + `ViewToggleLayout` shared component + per-(user, collection-module) persistence in a `useViewStore`-equivalent (chosen)** | Mirrors Notion + Airtable convergence (6-8 views is the SaaS sweet spot); shared `ViewToggleLayout` enforces consistent UX across modules; per-(user, collection) persistence respects user preference + survives navigation; module-specific views (Calendar requires Date field, Gantt requires start+end) opted in per module config; consumers can extend the catalogue via the same primitive (e.g. domain-specific Cladogram view for a phylogeny module) | 6 default views to maintain; per-view component complexity (Gantt is non-trivial); shared component must accommodate diverse module data shapes (column resolution, date field discovery) |
| B — Single view (Table only) | Simplest | Loses the modern SaaS UX expectation; every user gets the same UX regardless of task at hand |
| C — Per-module ad-hoc view implementations | Maximum per-module customisation | 5x reimplementation cost across N modules; inconsistent UX; users learn new patterns per module — productivity regression |
| D — External view engine (AG Grid Enterprise, Mosaic, Apache Superset) | Vendor-managed views | Enterprise SaaS cost; loses native UX integration; over-engineering for SaaS detail panels |
| E — Notion-style 7+ view (add List + Gallery + Chart) | Maximum catalogue | List largely duplicates Table; Gallery duplicates Cards; Chart belongs to analytics not collection visualisation — start minimal, extend per consumer demand (trip-wire b) |

## Decision

Chosen: **Option A — 6-view canonical catalogue (`Table`, `Cards`, `Calendar`, `Timeline`, `Kanban`, `Gantt`) + `ViewToggleLayout` + per-(user, collection) persistence**, because:

1. **Notion + Airtable convergence**: both ship ~6-8 views in this exact shape. The boring pattern.

2. **`Table` + `Cards` as defaults**: Table for dense data scanning (the LIMS / CRUD bread-and-butter), Cards for visual browsing of richer items. Every collection module gets these without per-module config.

3. **`Calendar` + `Timeline` + `Kanban` + `Gantt` opt-in per module**: each requires a data shape the module must declare:
   - `Calendar` — requires a `Date` field declared on the model.
   - `Timeline` / `Gantt` — require `startDate` + `endDate` (or `dueDate`).
   - `Kanban` — requires a `status` CWA enum (per [AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md)) to group columns.
   The module's collection config declares which views are applicable.

4. **Shared `ViewToggleLayout` primitive**: a single shared component renders the toggle (the row of view-type buttons at top of the collection page) + dispatches to the right view component. Module consumers wrap their collection page in `<ViewToggleLayout views={['table','cards','kanban']} data={items}>`.

5. **Per-(user, collection) persistence**: a Zustand store ([AgDR-0050](AgDR-0050-zustand-as-client-state-library.md)) holds `Record<collectionKey, ViewType>` keyed by module + (optionally) per-view filter state. Survives reloads (localStorage persist). The user's choice persists per module independently.

6. **Composes with [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) (folder structure)**: `ViewToggleLayout` + view components live in `src/components/views/` shared.

7. **The catalogue is the standard set, not a closed ceiling — the view system is an OPEN registry.** A `viewType → renderer` registry holds the 6 standard views pre-registered, and **consumers register additional module-specific custom view types** (a domain visualisation — a plate-grid for a microplate module, a Cladogram/phylogenetic tree, a heat-map for analytics) by adding a registry entry. The dispatcher resolves any view id through the registry and **never changes** when a view type is added — the **Open/Closed Principle**: _"You should be able to extend the behavior of a system without having to modify that system"_ ([Martin, The Open/Closed Principle](https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html); Meyer's original). This is the same mechanism as **Grafana panel plugins**, where a custom visualisation is a React component registered through the plugin's `module.ts` entry point — extending the host without touching its core ([Grafana — anatomy of a plugin](https://grafana.com/developers/plugin-tools/key-concepts/anatomy-of-a-plugin)). The shared `ViewToggleLayout` + the persistence store key on the **string view id**, so standard and custom views toggle and persist uniformly. Making this first-class (not a footnote) is deliberate: a consumer that implements the registry as a *closed* map keyed only by the standard catalogue silently loses the extensibility and is forced back into per-feature ad-hoc view wiring — the exact regression this AgDR prevents.

8. **Boring choice (0 McKinley innovation tokens)**: 6-view catalogue + per-collection persistence = textbook multi-domain SaaS. Zero invention.

9. **`standard-adoption` synthesis kind**: this AgDR adopts the Notion/Airtable convergent catalogue verbatim.

10. **`Feed` — the aggregator-stream view ([AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) SYSTEM-kind surfaces).** Distinct from the six record-collection views above (each re-renders one collection's records): `Feed` renders a **reverse-chronological, grouped, infinite-scroll event stream** aggregated from many sources — the canonical layout for SYSTEM-kind surfaces (notifications, activity/history) per AgDR-0224. It registers in the same open `viewType → renderer` registry (§7) keyed on `'feed'`, so it toggles + persists uniformly, and requires only a `timestamp` ordering field (no record schema). It is **not** a per-collection-module toggle option — a SYSTEM surface ships `views: ['feed']` alone. Added on consumer demand: trip-wire (b) realized.

## Consequences

### Canonical contract (tier 3 checklist)

A checklist (`fragments/checklists/view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md`) enumerates the conformance items.

### View catalogue

| View | Required data shape | Typical use case |
|---|---|---|
| `Table` | (any) | Dense data scanning, sorting, multi-column filter |
| `Cards` | (any, but ideal with `imageUrl` / `description`) | Visual browsing |
| `Calendar` | Item has `date: DateTime` | Date-anchored items (events, deadlines) |
| `Timeline` | Item has `startDate` + `endDate` | Roadmap, project schedule |
| `Kanban` | Item has `status: enum` (CWA per AgDR-0204) | Status-flow workflow |
| `Gantt` | Item has `startDate` + `endDate` + optional `dependencies` | Project planning with task dependencies |
| `Feed` | Item has `timestamp: DateTime` (+ optional `groupKey`) | Aggregator streams (SYSTEM-kind per AgDR-0224): notifications, activity/history — reverse-chron, grouped, infinite-scroll. Not a record-collection toggle (Decision §10) |

### `ViewToggleLayout` shape

```typescript
interface ViewToggleLayoutProps<T> {
  views: ViewType[];  // subset of ['table', 'cards', 'calendar', 'timeline', 'kanban', 'gantt', 'feed']
  data: T[];
  columns?: ColumnDef<T>[];  // for table/cards
  dateField?: keyof T;        // for calendar
  rangeFields?: { start: keyof T; end: keyof T };  // for timeline/gantt
  statusField?: keyof T;       // for kanban
  // ... other view-specific props
  collectionKey: string;       // unique key for persistence (e.g. 'projects', 'tasks')
}
```

### Persistence

A Zustand store keyed by `collectionKey`:

```typescript
interface ViewStore {
  views: Record<string, ViewType>;  // collectionKey → ViewType
  setView: (collectionKey: string, view: ViewType) => void;
  filters: Record<string, FilterState>;
  setFilters: (collectionKey: string, filters: FilterState) => void;
}
```

`persist` middleware persists to localStorage under key `views-store-v1`.

### Trip-wires

- **(a) Module-specific views**: domain-specific visualisations (Cladogram for phylogeny, Phenogram for biology, Heatmap for analytics) extend the catalogue per consumer — this is the open-registry mechanism made first-class in **Decision §7**, not a special case. Register the custom view as a `viewType → renderer` entry (string-keyed, like a Grafana panel plugin); the shared `ViewToggleLayout` + persistence accept the extended id set with no dispatcher change. A consumer must NOT implement the registry as a closed `Record<StandardViewType, …>` map — that re-closes the catalogue and forces the per-feature ad-hoc wiring this AgDR removes.
- **(b) Additional canonical views**: `List` (vs Table — minimal columns) + `Gallery` (vs Cards — image-only) — extend the canonical catalogue if consumer demand justifies (rare beyond Table/Cards). **`Feed` (the aggregator-stream view) was added on this basis — Decision §10, [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md).**
- **(c) Per-org / per-team shared views**: today persistence is per-user. If labs / teams want shared "we always look at this" view, add a backend `SavedView { collectionKey, owner, isShared, config }` table.
- **(d) View-specific filter state**: each view may have its own filter / sort / group state. Persist per `(collectionKey, viewType)` pair, not just per `collectionKey`.
- **(e) Large dataset performance**: Table / Cards must virtualize ([AgDR-0063](AgDR-0063-tanstack-react-virtual-as-list-virtualization.md) tanstack-virtual) above ~500 items. Calendar / Timeline / Gantt have native culling. Kanban must lazy-load per column.
- **(f) Mobile view degradation**: Calendar / Timeline / Gantt degrade on narrow viewports — fall back to Cards on mobile.
- **(g) Server-side filter / pagination**: when the dataset exceeds client-side fetch budget, push filter/sort/pagination to the backend; the view components consume a paginated cursor instead of the full array.

## Baseline & Deviations

**Baseline:** [Notion — Views, filters, and sorts](https://www.notion.com/help/views-filters-and-sorts) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260603084614/https://www.notion.com/help/views-filters-and-sorts
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Catalogue size | Notion: 7 views (+Chart for analytics) | Paved-road: 6 collection views + a `Feed` aggregator-stream view (Chart belongs to analytics dashboards, not collection visualisation) | Smaller catalogue surface area; Chart extension is consumer-side per-collection |
| Per-database vs per-(user, database) persistence | Notion: per-database shared persistence (workspace owners create views; all members see them) | Paved-road: per-(user, collection) — each user picks their preference independently | SaaS detail panels are individual workflows; shared views are trip-wire (c) for collaborative needs |
| Filter persistence | Notion: per-view filter state shared | Paved-road: per-(user, collection, view) | Personal-preference grain consistent with persistence |
| Form view | Airtable ships `form` view | Paved-road: form view NOT in catalogue (forms are entity-creation, distinct UX from collection visualisation) | Form belongs to entity-creation flows, not collection views |

## Artifacts

- This AgDR
- [Notion — Views, filters, and sorts](https://www.notion.com/help/views-filters-and-sorts) — vendor-docs SourceTier — primary baseline
- [Airtable — Views overview](https://support.airtable.com/docs/views-overview) — vendor-docs SourceTier — view-types peer reference
- [Linear — Documentation](https://linear.app/docs) — vendor-docs SourceTier — List + Board peer
- [Trello / Jira — Board](https://www.atlassian.com/software/jira) — vendor-docs SourceTier — Kanban canonical
- [Grafana — anatomy of a plugin](https://grafana.com/developers/plugin-tools/key-concepts/anatomy-of-a-plugin) — vendor-docs SourceTier — the open view registry precedent: a custom visualisation is a React component registered through the plugin's `module.ts` entry point, extending the host without modifying its core (Decision §7)
- [Robert C. Martin — the Open/Closed Principle](https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html) — independent-press SourceTier — _"extend the behavior of a system without having to modify that system"_: open for extension (register a new view), closed for modification (the dispatcher never changes)
- Related AgDRs:
  - [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) — `ViewToggleLayout` location
  - [AgDR-0050](AgDR-0050-zustand-as-client-state-library.md) — Zustand for `useViewStore`
  - [AgDR-0063](AgDR-0063-tanstack-react-virtual-as-list-virtualization.md) — virtualization for Table/Cards at scale
  - [AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) — Kanban grouping requires CWA enum `status`
  - [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) — the `Feed` view (Decision §10) is the canonical layout for SYSTEM-kind aggregator streams
