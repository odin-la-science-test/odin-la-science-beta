---
title: 'Frontend module system (C4 level 3 — Component)'
description: 'How the OLS module engine works end-to-end: the registry singleton, the ModuleDefinition contract, the app shell, data flow, and inter-module SPI.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs:
  [
    'AgDR-0147',
    'AgDR-LOCAL-0004',
    'AgDR-LOCAL-0005',
    'AgDR-LOCAL-0012',
    'AgDR-LOCAL-0007',
    'AgDR-LOCAL-0013',
    'AgDR-0046',
    'AgDR-0050',
    'AgDR-0080',
    'AgDR-0207',
    'AgDR-0209',
    'AgDR-LOCAL-0021',
    'AgDR-0224',
    'AgDR-LOCAL-0030',
    'AgDR-LOCAL-0008',
  ]
---

# Frontend module system (C4 level 3 — Component)

A C4 **Component** view (per [AgDR-0147](../agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)) of the OLS frontend "container" (the React SPA). It is the single place that explains **how the module engine works end-to-end** — read this before designing anything that touches a module, the registry, or the shell. The decisions that govern each piece are in the AgDRs cited inline (and indexed by file in [`../agdr/GOVERNANCE-INDEX.md`](../agdr/GOVERNANCE-INDEX.md)).

## The picture

```mermaid
flowchart TB
  subgraph features["Feature modules — src/features/&lt;mod&gt;/ (AgDR-LOCAL-0004 §5-file convention)"]
    def["definition.ts<br/>(the ModuleDefinition)"]
    api["api.ts / hooks.ts<br/>(orval client + query SPI)"]
    page["page.tsx<br/>(data + the 6 views)"]
  end
  reg["Module Registry — singleton<br/>src/lib/module-registry/ (AgDR-LOCAL-0004)"]
  subgraph shell["App shell — src/components/common/ (AgDR-LOCAL-0005: Classic + IDE)"]
    router["Router"]
    palette["Command palette"]
    bars["Activity bar / sidebars"]
    dash["Dashboard / settings"]
  end
  def -->|registry.register at module load| reg
  reg -->|getByRoute| router
  reg -->|getCommands / getSections| palette
  reg -->|getActivityPanels / getSidebarPanels / getTips| bars
  reg -->|getWidgets / getSettings| dash
  page --> api
  api -->|generated REST client| backend["Backend API (orval, AgDR-0080)"]
```

## How a module is defined

A module is **five files** in `src/features/<mod>/` (`definition.ts`, `api.ts`, `hooks.ts`, `types.ts`, `page.tsx`), per [AgDR-LOCAL-0004](../agdr/local/AgDR-LOCAL-0004-module-registry-extension-architecture.md). The heart is `definition.ts`, which exports a typed **`ModuleDefinition`** (the contract in `src/lib/module-registry/types.ts`). It declares the module's identity (`id`, `moduleKey`, `translationKey`, `icon`, `accentColor`, `platform`, `category`, **`kind`** — the product/system/cross-cutting axis, see below), its `route` (a lazy-loaded `page.tsx`), and any **capabilities** it opts into:

- `search` — a federated search provider (the `@`/`#` command-palette SPI)
- `commands` / `sections` — entries discovered by the command palette
- `activityPanel` / `sidebarPanels` — panels contributed to the shell zones
- `widgets` / `settings` / `tour` / `tips` / `lifecycle`
- `guestAccess` ([AgDR-LOCAL-0007](../agdr/local/AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)) and `notificationProvider` ([AgDR-LOCAL-0013](../agdr/local/AgDR-LOCAL-0013-notification-provider-per-module.md))

The contract is **open for extension**: a new per-module capability is a new optional field on `ModuleDefinition` + a registry getter + a shell consumer — never a hardcoded `if (module === 'x')` in the core.

## The four module KINDs (what a surface IS)

Not every registered surface is the same **kind** of thing. Per the module-KIND taxonomy ([AgDR-0224](../agdr/AgDR-0224-module-kind-taxonomy-shell-surface-placement.md), paved-road) and its OLS classification ([AgDR-LOCAL-0030](../agdr/local/AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md)), `ModuleDefinition.kind` is a first-class axis — **orthogonal** to `platform` (which hub) and to the layout (content shape). The classifying test (Fowler CQRS write-vs-read): _delete every other module — what's left?_

| KIND               | Test                                                         | Examples                                                            | Treatment (code · UI · access · icon · layout)                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **product**        | owns a domain write-model — keeps its own content            | bacteriology, inventory, chat, video-call, notebook… (~30)          | registered module · **primary navigation** · **tier-gated** (LOCAL-0007) · bespoke brand `svgIcon` · `collection` / `sections`                                                                                                                                                                                                                                                                                                                                                            |
| **system**         | owns nothing — aggregates/reflects others (read model)       | notifications, history, settings, profile, search, command-palette  | shell-owned · **never gated** · generic Lucide glyph · **placed per source** — received feeds (notifications) → top-right **utility cluster** (both modes); the history **browser** → an IDE-tier **Timeline view** (AgDR-0197), not the cluster; settings/profile → Manage/Account menus; search → Cmd+K overlay · **FEED** layout (interactive: sort/dismiss/clear; history = undo/redo) · reached by **role accessor** (`getNotificationProvider()`), never `getById('notifications')` |
| **cross-cutting**  | overlays other modules' entities by `(entityType, entityId)` | annotation, signet, favorites, collection, archive                  | [LOCAL-0008](../agdr/local/AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) morph map · per-entity action bar **+** an aggregate view · not gated · generic glyph                                                                                                                                                                                                                                                                                                                     |
| **shared-service** | a capability consumed via an SPI port                        | file-storage (chat/video-call additionally _provide_ notifications) | invoked inside consumers (e.g. an attach picker) · not a hub product                                                                                                                                                                                                                                                                                                                                                                                                                      |

This single axis resolves the flattening that made **notifications** ship as a gated Lab product and let the shell hard-code `getById('notifications')`. The access-tier catalogue (LOCAL-0007) lists **only `kind:'product'` keys**; system / cross-cutting / shared-service surfaces are _not_ "Pro features." A SYSTEM surface is **read-_model_, not read-_only_** — it has its own actions, it just owns no domain. (Encoding the field + migrating notifications is the LOCAL-0030 implementation step.)

## The five layout paradigms (what content SHAPE a page is)

A second first-class axis, **orthogonal to KIND** (a `product` can be a collection _or_ a master-detail comm): the **layout paradigm** — how a module's `page.tsx` is shaped — declared by the **shell-blessed factory** it uses (paved axis [AgDR-0230](../agdr/AgDR-0230-page-shape-layout-paradigm-taxonomy.md), applied by [AgDR-LOCAL-0034](../agdr/local/AgDR-LOCAL-0034-module-layout-paradigm-taxonomy.md)). Declare the config, the shell derives chrome / placement / persistence (registry contract, LOCAL-0004).

| Paradigm                   | Realised by                                     | Examples                            |
| -------------------------- | ----------------------------------------------- | ----------------------------------- |
| **Collection** (default)   | `createCollectionPage` → `CollectionLayout`     | bacteriology, notes, equipment (28) |
| **Master-detail / comm**   | `createMasterDetailPage` → `MasterDetailLayout` | chat, mail                          |
| **Calculator / tool**      | `SectionsLayout` (`sections[]`)                 | biotools, buffer-calc               |
| **System feed**            | `createCollectionPage` + `views: ['feed']`      | notifications                       |
| **Custom-view collection** | `createCollectionPage` + `registerView`         | microplate, phylogeny               |

The paradigm is **inferred** from the factory, not a declared field (minimal-authoring). Audits treat all five as conformant and flag only **true drift** (a collection module hand-rolling `page.tsx`; a comm module not using `MasterDetailLayout`). `MasterDetailLayout` is the 3rd factory that ends the chat/mail hand-rolled split (LOCAL-0034 §3).

## How the registry works

`src/lib/module-registry/registry.ts` is a **singleton** (`registry`). Each module calls `registry.register(definition)` at load. The registry keeps the module + route + moduleKey indexes and exposes **read-only getters** — `getAll`, `getByRoute`, `getByPlatform`, `getSearchProviders`, `getCommands`, `getActivityPanels`, `getWidgets`, `getSections`, `getSettings`, `getTours`, `getTips`, `getByCategory`. The core shell references modules **only** through these getters; it never names a module. `filterAccessibleModules` applies the access tiering (AgDR-LOCAL-0007).

## How the shell consumes it

The app shell (`src/components/common/`) is fully **registry-driven**: the router resolves routes from `getByRoute`; the command palette reads commands + sections + search providers; the activity bar and sidebars render the contributed panels; the dashboard reads widgets; settings aggregates module settings. Per [AgDR-LOCAL-0005](../agdr/local/AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md) there are **two shells sharing the same registry** — a Classic shell (default, novice-friendly) and an IDE shell (VS-Code-style, panel zones persisted by the `panel-registry` store in `src/stores/`). A module written once works in both.

## Data flow

Modules do not fetch data directly: they call the **orval-generated REST client** under `src/api/generated/` (per [AgDR-0080](../agdr/AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)) via TanStack Query hooks in `hooks.ts`. The generated client is the contract boundary to the backend; `api.ts` wraps it as the module's query SPI.

## Inter-module communication (SPI)

Modules never import each other directly. They interact through **named SPI ports** ([AgDR-LOCAL-0012](../agdr/local/AgDR-LOCAL-0012-inter-module-spi-contract.md), Cockburn hexagonal): the `search` provider is one such port; cross-module reads go through typed query SPIs; cross-module reactions go through typed domain events. `docs/reference/modules.md` is the Published Language for these contracts.

## Where the collection views live

The 6-view collection catalogue (Table, Cards, Calendar, Timeline, Kanban, Gantt per [AgDR-0207](../agdr/AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md), TanStack Table per [AgDR-0209](../agdr/AgDR-0209-tanstack-table-via-shadcn-data-table-as-canonical-table-engine.md)) — plus the **FEED** view ([AgDR-0207 §10](../agdr/AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md)) for **SYSTEM** aggregator streams (notifications, history; reverse-chron, grouped, interactive) — is a **declared capability** on `ModuleDefinition` ([AgDR-LOCAL-0021](../agdr/local/AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md)). A data module sets `collection: { views: [...], kanban?/calendar?/timeline?/gantt? field mappings }`; `registry.getCollection` exposes it, and the shared `CollectionView` dispatcher (`src/components/modules/views/`, an open/closed `viewType → renderer` registry) renders the chosen view from the headless data — no per-feature wiring. The chosen view persists per-(user, collection) (`useCollectionViewStore`). Kanban supports drag-and-drop status changes (@dnd-kit) via a declared `useKanbanMove` handler. All data modules — including projects (kanban/gantt) and reservation (calendar/timeline) — go through this one system; there are no bespoke view components.

## See also

- [AgDR-LOCAL-0004](../agdr/local/AgDR-LOCAL-0004-module-registry-extension-architecture.md) — the registry + `ModuleDefinition` contract (governs `src/lib/module-registry/**`)
- [Containers (C4 level 2)](containers.md) — the system this component sits inside
- [`../reference/modules.md`](../reference/modules.md) — the inter-module SPI Published Language
- [`../tutorials/module-creation-guide.md`](../tutorials/module-creation-guide.md) — how to _create_ a module (this doc explains how it _works_)
