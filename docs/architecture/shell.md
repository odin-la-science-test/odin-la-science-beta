---
title: 'App shell (C4 level 3 — Component)'
description: 'How the OLS app shell works: Classic vs IDE mode, desktop vs mobile, the VS-Code-style zone/panel/editor-group layout engine, and the shell elements.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs:
  [
    'AgDR-0147',
    'AgDR-LOCAL-0005',
    'AgDR-LOCAL-0024',
    'AgDR-LOCAL-0025',
    'AgDR-LOCAL-0026',
    'AgDR-LOCAL-0027',
    'AgDR-0201',
    'AgDR-0203',
    'AgDR-0208',
    'AgDR-0060',
    'AgDR-0050',
    'AgDR-0224',
    'AgDR-LOCAL-0030',
  ]
---

# App shell (C4 level 3 — Component)

A C4 **Component** view (per [AgDR-0147](../agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)) of the **chrome** around the modules — everything in `apps/web/src/components/common/` (~80 components). The modules themselves and how the shell consumes them are in [module-system.md](module-system.md); this doc is the shell's own machinery. Read it before touching layout, panels, the activity bar, responsive behaviour, or anything Classic-vs-IDE. Governing decisions are cited inline and indexed in [`../agdr/GOVERNANCE-INDEX.md`](../agdr/GOVERNANCE-INDEX.md).

> **Target model (being aligned).** The shell's structure is governed by a 5-AgDR family: **[AgDR-LOCAL-0024](../agdr/local/AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md)** (canonical regions + one parameterized shell + vocabulary — see the [glossary](glossary.md#shell-regions-canonical--agdr-local-0024)), **[AgDR-LOCAL-0025](../agdr/local/AgDR-LOCAL-0025-declarative-module-action-distribution.md)** (declarative action distribution — descriptor → derived surface; no per-module menu in the Title Bar; checkbox selection), **[AgDR-LOCAL-0026](../agdr/local/AgDR-LOCAL-0026-panel-sidebar-management.md)** (panel/side-bar placement, movability, split, persistence; Primary left / Secondary right), **[AgDR-LOCAL-0027](../agdr/local/AgDR-LOCAL-0027-shell-surface-compositing-inset-content.md)** (Arc-style inset-content compositing — Classic-shipped, IDE follow-up), and the **module-KIND axis** ([AgDR-0224](../agdr/AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) / [AgDR-LOCAL-0030](../agdr/local/AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md)) that decides which surfaces are **products** (primary navigation) vs **system** (the utility area — account/settings/notifications, top-right, never gated, reached by role accessor). The body below describes the **current** implementation; the per-mode component names + the already-removed `placement` contract are rewritten to the canonical vocabulary in the same commit as the aligning refactor.

## The picture

```mermaid
flowchart TB
  root["app-shell.tsx<br/>(root orchestrator)"]
  root -->|layoutMode persisted in workspace store| pick{"layoutMode?"}
  pick -->|classic| classic["ClassicShellLayout<br/>(Arc-style: sidebar + nav + cards)"]
  pick -->|ide| dev{"viewport ≥ 1024px?"}
  dev -->|desktop| ide["DesktopResizableLayout<br/>(VS-Code workbench)"]
  dev -->|mobile| mob["MobileLayout + MobileBottomBar"]
  subgraph parts["IDE workbench parts (src/stores/panel-registry)"]
    act["Activity bar"]
    zones["Zones: activity-panel / primary / secondary"]
    tabs["Tabs / stacked + editor groups + split"]
    status["Status bar"]
  end
  ide --> parts
```

## Two shells, one contract (AgDR-LOCAL-0005)

Per [AgDR-LOCAL-0005](../agdr/local/AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md), OLS ships **two parallel shells that share the `ModuleDefinition` contract** (LOCAL-0004): a **Classic** shell (default, novice-friendly — Arc-browser style: a vertical sidebar + nav + card content) and an **IDE** shell (advanced, VS-Code-style). `app-shell.tsx` reads `layoutMode` (persisted in the **workspace store**, a VS-Code-workspace-style object holding recents / pinned / contexts / snapshots) and renders `ClassicShellLayout` or the IDE layout. A module written once renders identically in both — the shells provide chrome, the module fills `route.element`. The choice is **per-user preference**, not per-role.

## Desktop vs mobile (responsive)

The IDE shell is **responsive**: above the **1024px** breakpoint it renders `DesktopResizableLayout` (the full workbench); below it, `MobileLayout` + `MobileBottomBar` + `mobile-sidebar-overlay` (the workbench zones collapse to overlays + a bottom bar). The breakpoint is checked via `window.matchMedia('(min-width: 1024px)')` (`use-module-shell.ts`); keyboard shortcuts are desktop-only (`use-keyboard-shortcuts.ts`, ≥1024px). This follows the **mobile-first responsive baseline** (progressive enhancement from the smallest viewport).

**Adaptive chrome — actions relocate, they don't disappear.** Shell actions are declared, not hand-placed per breakpoint: each module contributes `ModuleAction[]` carrying a semantic **descriptor** — `category` / `priority` / `context` / `target` (AgDR-LOCAL-0025) — plus a `mobile` flag. A single derivation (`deriveActionSurface` / `distributeActions` in `module-action-surface.ts`) maps that descriptor to a surface per (mode × device): the Module Action Band primary zone (capped at 3) as direct buttons, the `⋯` overflow for secondary/rare, the representation slot for the view control, the contextual bar for `context: selection`, and a **FAB** for the `create` primary on mobile. The legacy `placement: 'toolbar' | 'menu' | 'both'` flag has been removed. So a module declares an action once; the shell derives its place in Classic, IDE, desktop, and mobile.

## The IDE layout engine (VS-Code workbench)

The IDE shell implements the **VS Code Workbench** layout ([VS Code UI](https://code.visualstudio.com/docs/getstarted/userinterface): Title Bar, Activity Bar, Side Bar, Panel, Editor Group, Status Bar). Its state lives in the **panel-registry store** (`src/stores/panel-registry/`, Zustand per [AgDR-0050](../agdr/AgDR-0050-zustand-as-client-state-library.md)):

- **Zones** — `activity-panel`, `primary`, `secondary` (`PanelZone`). Each zone holds a stack of panels contributed by modules (`activityPanel` / `sidebarPanels` on `ModuleDefinition`).
- **View mode per zone** — `tabs` or `stacked` (`SidebarViewMode`).
- **Editor groups + split** — panels carry an `editorGroupId`; `split-editor-pane` / `tab-manager` / `tab-bar` render side-by-side groups (the "open editors side by side" + locked-group pattern).
- **Drag & drop** — `shell-dnd-context` / `tab-dnd-context` move panels and tabs between zones/groups.

`layout-renderer.tsx` + `panel-renderer-components.tsx` turn the store state into the rendered workbench.

## The shell elements

Common chrome (both shells, unless noted), all in `components/common/`:

- **Activity bar** (`activity-bar/`) — icon rail to switch the active panel/view (VS-Code Activity Bar). **IDE-only** (the Classic shell uses its side nav instead).
- **Sidebars** — `global-sidebar/`, `unified-sidebar`, `classic-sidebar`, `overlay-sidebar`, `sidebar-stack`, `sidebar-portal-zone`.
- **Command palette** (`command-palette.tsx`, [AgDR-0201](../agdr/AgDR-0201-command-palette-cmd-k-federated-provider-spi-shell-search.md)) — Cmd+K with `>` commands / `@` entities / `#` tags, federated over module search providers.
- **Title Bar** (`menu/title-bar.tsx`, IDE) — app/module menus + **breadcrumbs**. The separate **`app-top-bar.tsx`** is a **desktop hub header** (carries the account `UserMenu`), _not_ the Title Bar — do not conflate them.
- **Status bar** (`status-bar/`) — **full in IDE**; in Classic a **minimal conditional rendering** materialises only for the essential offline/sync + pending indicator ([LOCAL-0024](../agdr/local/AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) §101). Hosts offline/sync state, the current module label, and a notifications badge.
- **Utility cluster** (account · settings · notifications bell) — the always-available **interactive** global utilities, **top-right of the header in both modes** ([NN/g utility navigation](https://www.nngroup.com/articles/utility-navigation/) — top-right corner); never primary nav, never gated, reached by **role accessor**, never a hardcoded module id ([AgDR-0224](../agdr/AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) / [LOCAL-0030](../agdr/local/AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md)). **Online/sync is passive status → the status bar, not the cluster.** The **history browser is not in the cluster** either — it is an IDE-tier Timeline view (AgDR-0197). _Current code scatters the cluster across `app-top-bar` / `classic-sidebar` footer / `mobile-bottom-bar` (two IDE account menus) → target collapses to one top-right cluster._
- **Bottom panel** (`bottom-panel/`, `bottom-panel-overlay`) — the workbench Panel area. Tabs (`DynamicBottomTab`) carry an origin (shell-common / module / contextual) and a `context` (`always` | `selection`) that **derives** where they surface ([LOCAL-0026](../agdr/local/AgDR-LOCAL-0026-panel-sidebar-management.md) §9): the IDE bottom bar; the classic ⋯ / mobile ⋮ overflow for `always` module tabs; the View menu for the shell-common Output. **Selection-driven tabs (comparison) are opened only by their action, never listed as a standalone opener.** Declare static tabs via `ModuleDefinition.bottomPanelTabs`; `registerTab` is the runtime/contextual exception.
- **Tabs** (`tab-bar/`, `tab-manager`, `tab-context-menu`), **split editor** (`split-editor-pane`, `editor-group-context`).
- **Dashboard widgets** (`widgets/`, [AgDR-0060](../agdr/AgDR-0060-react-grid-layout-as-drag-resize-dashboard-grid.md) react-grid-layout), **settings** (`quick-settings`), **menus** (`menu/`, `platform-mega-menu`).
- **Icons** — Lucide `DynamicIcon` + custom SVG channel ([AgDR-0203](../agdr/AgDR-0203-lucide-react-plus-custom-svg-dual-channel-icon-system.md)).
- **Help** — `/help` route + `tour-launcher` ([AgDR-0208](../agdr/AgDR-0208-in-app-help-route-driver-js-tour-launcher-plus-external-docs.md)).
- **Focus mode**, **guest/beta banners**, **error boundaries** (`root-error-boundary`, `error-shell`, `module-error-boundary`).

## How a module plugs into the shell

A module never touches shell internals. It declares chrome contributions on its `ModuleDefinition` (`activityPanel`, `sidebarPanels`, `commands`, `sections`, `widgets`, `settings`, `tour`); the shell reads them through the registry getters and renders them into the right zone/surface — in Classic and IDE, desktop and mobile. See [module-system.md](module-system.md).

## Choosing a surface ([AgDR-LOCAL-0035](../agdr/local/AgDR-LOCAL-0035-surface-selection-rule.md))

Which surface hosts a UI concern is **derived from the concern's nature**, not hand-placed — the discriminant is **modal vs non-modal** (a focused task vs continuous support of the content; Apple HIG Modality, NN/g). Declare the nature; the shell picks the surface and degrades it by window-size class (compact `<600` / medium `600–839` / expanded `≥840` → Mobile / Classic / IDE):

| Concern                                       | Surface                                  | Mobile degrade             |
| --------------------------------------------- | ---------------------------------------- | -------------------------- |
| persistent support (nav / filters)            | **Primary Side Bar**                     | bottom nav bar             |
| support of the selected item (inspector)      | **Secondary Side Bar**                   | resizable sheet            |
| wide supplementary (output / diff / overview) | **bottom Panel**                         | modal bottom sheet         |
| focused transient task                        | **Modal / Sheet**                        | full-screen / bottom sheet |
| universal command                             | **Command Palette**                      | search sheet               |
| persistent session (active call)              | **Global Overlay** (≥2 state indicators) | idem                       |
| on multi-selection                            | **contextual selection bar**             | idem                       |

Never hand-place an inline surface (e.g. a fixed-width `<div>` inspector) — declare the concern and let the shell derive it.

## See also

- [AgDR-LOCAL-0005](../agdr/local/AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md) — mode duality + workspace (governs `src/stores/workspace-store.ts`)
- [module-system.md](module-system.md) — the modules this shell hosts
- [Containers (C4 level 2)](containers.md) — the frontend container this sits inside
