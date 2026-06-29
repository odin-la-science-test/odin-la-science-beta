# Platform resource catalog

Everything the core makes available to modules. A module must NEVER re-implement what already exists here.

## 1. UI primitives (`@/components/ui`)

shadcn/ui components. All support `className` for Tailwind overrides.

| Component                                                        | Notable variants / Props                                                                                                                                                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `Button`                                                         | `variant`: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`, `gradient` / `size`: `default`, `xs`, `sm`, `lg`, `xl`, `icon`, `icon-sm`, `icon-lg` / `loading`: spinner + disabled |
| `Card` (+Header, Title, Description, Content, Footer)            | `variant`: `default`, `glass`, `elevated`, `outline`                                                                                                                                               |
| `Input`                                                          | Focus ring respects `--module-accent` automatically                                                                                                                                                |
| `Label`                                                          | Radix Label, `peer-disabled` support                                                                                                                                                               |
| `Separator`                                                      | `orientation`: `horizontal` / `vertical`                                                                                                                                                           |
| `Avatar` (+Image, Fallback)                                      | Radix Avatar, `rounded-full`                                                                                                                                                                       |
| `Tooltip` (+Trigger, Content, Provider)                          | `sideOffset=6`, card-style, animated                                                                                                                                                               |
| `DropdownMenu` (+Trigger, Content, Item, Label, Separator)       | Glassmorphic, `inset` on Item/Label                                                                                                                                                                |
| `ToggleGroup<T>`                                                 | Segmented control: `options`, `value`, `onChange`, `size`                                                                                                                                          |
| `IconButtonWithTooltip`                                          | `icon`, `tooltip`, `onClick`, `side` — ghost Button + Tooltip (200ms delay)                                                                                                                        |
| `ResizablePanelGroup` / `Panel` / `Handle`                       | `react-resizable-panels` v4, `withHandle` for grip icon                                                                                                                                            |
| `Toast` (+Provider, Viewport, Title, Description, Action, Close) | `variant`: `default`, `destructive`, `warning`, `success`                                                                                                                                          |
| `Badge`                                                          | `variant`: `default`, `secondary`, `success`, `warning`, `destructive`, `outline`, `gramPositive`, `gramNegative`, `coccus`, `bacillus`, `molecule`... / `size`, `dot`                             |
| `BooleanBadge`                                                   | `value: boolean                                                                                                                                                                                    | null`→ displays`+`/`-`/`?` |

**UI Animations**:

| Component                       | Usage                          |
| ------------------------------- | ------------------------------ |
| `FlipWords` / `FlipWordsInline` | Rotating words (Framer Motion) |
| `FlipIcons`                     | Rotating icons                 |

## 2. Module layouts (`@/components/modules/layout`)

### `ModuleLayout`

Root container for every module page. Reads `usePlatform()` to automatically derive the accent color and background (DotsBackground for Munin, GridsBackground for Hugin). Sets accent CSS variables (`--module-accent`, `--module-accent-subtle`, `--module-accent-muted`, `--color-ring`, `--color-primary`).

```tsx
<ModuleLayout>
  <ModuleHeader title={...} icon={...} />
  <ModuleContent>
    <ContentPrimary>{/* scrollable zone */}</ContentPrimary>
    <ContentDetail isOpen={...}>{/* detail panel */}</ContentDetail>
  </ModuleContent>
</ModuleLayout>
```

Context hook: `useModuleLayout()` → `{ sidebarOpen, setSidebarOpen, detailOpen, setDetailOpen, accentColor }`.

### `CollectionLayout<T>`

Unified layout for all collection modules (science, CRUD, utility). Handles automatically: shell integration (stores, tabs, recents, persistence), table/cards, filters, stats, detail panel, editor, search, comparison, export.

Internally uses `useModuleShell` for all shell integration.

> **Usage**: Do not use directly — prefer the `createCollectionPage` factory (see section 4).

### `SectionsLayout`

Generic layout for pages with TOC sidebar + scrollable sections. Supports search and IntersectionObserver. Density-aware. Used by Settings, Profile, Biotools, or any page organised into sections.

```tsx
<SectionsLayout
  title="Settings"
  icon={Settings}
  sections={[
    { id: 'general', icon: Globe, labelKey: 'settings.general', keywords: ['language', 'theme'] },
    { id: 'display', icon: Monitor, labelKey: 'settings.display' },
  ]}
  search={true} // default: true
  toc={true} // default: true if sections.length > 5
>
  {(filteredSectionIds) => (
    <>
      {filteredSectionIds.includes('general') && (
        <FormSection id="general" title="General" delay={0}>
          {/* fields */}
        </FormSection>
      )}
    </>
  )}
</SectionsLayout>
```

`children` accepts either a simple `ReactNode`, or a render prop `(filteredSectionIds: string[]) => ReactNode` for search filtering.

### `DashboardPageTemplate`

Platform home page (Atlas/Lab). Fetches modules via `useModulesByType`, renders a responsive grid of `FeatureCard`.

```tsx
<DashboardPageTemplate
  category="MUNIN_ATLAS" | "HUGIN_LAB"
  translations={{ titleText, subtitleText, loadingText, ... }}
  accentColor="hsl(...)"
  background={<DotsBackground />}
  icon={Microscope}
/>
```

## 3. Shared module components (`@/components/modules/shared`)

### Data and lists

| Component         | Main props                                                                                                      | Description                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `DataTable<T>`    | `data`, `columns: ColumnDef<T>[]`, `sort`, `onSort`, `selectedId`, `onSelect`, `isSelectionMode`, `selectedIds` | Table with sorting, selection, density-aware, loading skeleton        |
| `DataCardGrid<T>` | `data`, `config: CardConfig<T>`, same selection props                                                           | Responsive card grid (1→2→3 cols), badges, coloured `confidenceScore` |
| `Pagination`      | `currentPage`, `totalPages`, `totalItems`, `pageSize`, `onPageChange`                                           | Displays `n-m of total`, prev/next                                    |
| `VirtualList`     | `items`, `renderItem`, `itemHeight`                                                                             | Virtualised list, auto-used by `DataTable` when >200 items            |
| `SearchInput`     | `value`, `onChange`, `debounceMs=300`, `autoFocus`                                                              | Built-in debounce, search icon, clear button                          |

### Filters and stats

| Component          | Main props                                             | Description                                                                                              |
| ------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `FilterPanel`      | `filters: FilterConfig[]`, `activeFilters`, `onChange` | Chips for `select`, `multi-select`, `boolean`, `range`. "Clear all" button                               |
| `ModuleContextBar` | `stats: StatItem[]`, `leadingSlot?`                    | Animated horizontal bar, up/down/neutral trends, density-aware, optional slot (e.g.: CollectionSelector) |

### Detail and comparison

| Component              | Main props                                                  | Description                                                                                                       |
| ---------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `DetailPanel`          | `isOpen`, `onClose`, `title`, `subtitle`, `icon`, `actions` | Desktop: portal in the sidebar (secondary by default, movable). Mobile: slide-in overlay. Escape closes           |
| `DetailSection`        | `title`, `icon`                                             | Section inside a DetailPanel                                                                                      |
| `DetailRow`            | `label`, `value`, `copyable`                                | Label/value row with optional copy                                                                                |
| `DetailTags`           | `label`, `tags[]`, `variant`                                | Coloured tags                                                                                                     |
| `BooleanValueRow`      | `label`, `value: boolean                                    | null`                                                                                                             | Displays `+` / `-` / `?` |
| `ComparisonTabContent` | via `comparison-store`                                      | Comparison is displayed in the bottom panel (IDE) or via overlay (classic/mobile). Types in `comparison-types.ts` |

### States

| Component      | Main props                               | Description                                |
| -------------- | ---------------------------------------- | ------------------------------------------ | ------------------------------------ | -------------------------- |
| `EmptyState`   | `icon`, `title`, `description`, `action` | Fade-in, for empty lists                   |
| `ListSkeleton` | `layout: "grid"                          | "list"`, `count`, `itemHeight`, `columns?` | Loading skeleton for lists and grids |
| `LoadingState` | `message`, `theme: "munin"               | "hugin"                                    | "default"`, `size`                   | Wave animation with 5 bars |

### Selection

| Component           | Main props              | Description                       |
| ------------------- | ----------------------- | --------------------------------- |
| `SelectionCheckbox` | Standard checkbox props | Checkbox for multi-selection mode |
| `TooltipHeader`     | `label`, `tooltip`      | Column header with tooltip        |

### Actions and annotations

| Component               | Main props                                     | Description                                                                                                                                                      |
| ----------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EntityActionsBar`      | `entityActions` config                         | Action bar at the top of the detail panel. Configured via `entityActions` in `createCollectionPage`                                                              |
| `AnnotationPanel`       | `entityType`, `entityId`                       | Inline CRUD annotation panel. Uses `useEntityAnnotations`                                                                                                        |
| `AddToCollectionDialog` | `moduleId`, `entityId`, `open`, `onOpenChange` | Dialog to add an entity to a study collection. Uses `useMyCollections` and `useAddItem`                                                                          |
| `FavoriteButton`        | `entityId`, `entityType`                       | Favorite toggle (star). Uses `useFavoritesStore`                                                                                                                 |
| `ProgressWidget`        | —                                              | Dashboard widget showing streak, unlocked badges, entities created, modules visited, top modules. Uses `useProgressStore`. Rendered via `DashboardWidgetWrapper` |

| Component     | Main props                                                           | Description                                                                                                                                                      |
| ------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LabelSelect` | `module`, `category`, `value`, `onChange`, `placeholder`, `disabled` | Select with system + user values from `/api/labels/{module}/{category}`. "+" button to add a value. For DB label fields (not Prisma enums)                       |
| `ModuleLink`  | `to`, `entityId?`, `className?`                                      | Clickable link to another module. If `entityId` is provided, navigates with `?selected=ID` to auto-open the detail. `stopPropagation` included for use in tables |

### Identification (science modules)

| Component                        | Description                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `GenericIdentificationTools`     | Two accordions: biochemical profile (3-state toggles) + API code. Config via `IdentificationConfig` |
| `ToggleButton` / `BooleanToggle` | UI primitives for identification, 3-state cycle                                                     |

### View layouts

| Component             | Main props                                                                    | Description                                                                                                                                                                                                               |
| --------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ViewToggleLayout<T>` | `options: ToggleOption<T>[]`, `value: T`, `onChange`, `ariaLabel`, `children` | Generic wrapper for pages with view switching (table/cards/etc). Displays a right-aligned `ToggleGroup` in a border-b header, then `children` in flex-col min-h-0. Eliminates the duplicated pattern present in 3+ pages. |

### Forms

| Component            | Main props                                                                                        | Description                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FormSection`        | `title`, `icon`, `delay`, `description`, `headerAction`                                           | Animated form section with optional title and icon                                                                                                                    |
| `ImageViewer`        | `source` (File/string/HTMLImageElement), `showToolbar`, `showHistogram`, `compact`, `initialZoom` | Canvas image viewer: zoom, pan, fullscreen, filters (brightness, contrast, gamma, greyscale, inversion, thresholding), auto-contrast, live histogram. All client-side |
| `SidebarFormBody`    | `children`, `className`                                                                           | Density-aware scrollable zone for forms inside a sidebar (primary or secondary)                                                                                       |
| `SidebarFormField`   | `label`, `children`, `className`, `error`                                                         | Label + input wrapper (lowercase labels, text-xs). `error` displays a validation message in red below the field                                                       |
| `SidebarFormActions` | `children`, `className`                                                                           | Sticky footer with border-top, density-aware                                                                                                                          |

## 4. Factories

| Factory                     | Import                              | Input                                                                                                                                                                                                        | Output                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createCollectionPage`      | `@/lib/create-collection-page`      | `CollectionPageConfig<T>` — moduleKey, title, icon, columns, cardConfig, filters, stats, detail, editor, identification, export                                                                              | Full page component with tabs, recents, workspace persistence, status bar, toolbar, filter portal, detail portal, split view                                                                                                                                                                                                                                                                                        |
| `createModuleApi`           | `@/api/module-api-factory`          | `(api, baseUrl, { identification?, crud? })`                                                                                                                                                                 | API object with `getAll`, `getById`, `search`, `identifyByApiCode`, `identifyByProfile`, `create`, `update`, `delete`                                                                                                                                                                                                                                                                                               |
| `createModuleHooks`         | `@/hooks/create-module-hooks`       | `(moduleApi, moduleName)`                                                                                                                                                                                    | `{ useList, useItem, useSearch, useIdentifyByProfile, useIdentifyByApiCode, keys }`                                                                                                                                                                                                                                                                                                                                 |
| `createCrudHooks`           | `@/hooks/create-crud-hooks`         | `(api: CrudModuleApi<T,TCreate,TUpdate>, moduleName, options?: CrudHooksOptions)` — options: `optimistic` (default true), `events`, `toggles`, `subResources`, `moduleId` (auto-log activity), `activityLog` | `{ keys, useList, useDetail, useSearch, useCreate, useUpdate, useDelete, useRestore, useBatchDelete, useToggle{Field}*, useAdd{SubResource}*, useRemove{SubResource}* }` — factory for CRUD modules without identification (contacts, annotations, notifications, etc.). Handles optimistic updates, undo/redo, activity logs, event bus. Prefer `createCollectionPage` which integrates this factory automatically |
| `createDrilldownPage`       | `@/lib/create-drilldown-page`       | `DrilldownPageConfig<TParent, TChild>` — moduleKey, icon, parentRoute, useParentDetail, getParentName, useData, columns, detail, editor, translations                                                        | Child page component with auto route param extraction, dynamic breadcrumb, data scoped to parent, `parentId` injected into the editor                                                                                                                                                                                                                                                                               |
| `createIdentificationTools` | `@/lib/create-identification-tools` | `(getConfig, useProfile, useApiCode, options?)`                                                                                                                                                              | Pre-configured `IdentificationTools` component. `options`: `{ activityLogKey, activityIcon, accentColor }` to automatically log to the bottom panel Activity                                                                                                                                                                                                                                                        |

## 5. Stores available to modules

### Shell integration stores (the module registers here)

| Store                   | Import                          | Role                                                                                 | API                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useModuleToolbarStore` | `@/stores/module-toolbar-store` | Exposes module actions to the menu bar and toolbar                                   | `register({ moduleKey, actions: ModuleAction[] })` — actions are generic (`id`, `labelKey`, `icon`, `placement`, `action`, `isActive?`, `isDisabled?`). Use the builders from `@/lib/module-action-builders` (`createViewModeAction`, `createCompareAction`, `createExportAction`, `createNewItemAction`, `createSelectAction`) or create `ModuleAction` directly. `createSelectAction` enables batch selection mode (without comparison) |
| `usePanelRegistryStore` | `@/stores/panel-registry-store` | Unified store for all sidebars (zones, panels, portal targets, DnD, filters, detail) | `registerPanel(...)` / `addToZone(zone, id)` / `setPortalTarget(id, group, el)` / `registerFilters(reg)` / `hideFilterGroup(id)` — replaces the old `module-detail-store` and `module-filters-store`                                                                                                                                                                                                                                      |
| `useStatusBarStore`     | `@/stores/status-bar-store`     | Adds items to the status bar                                                         | Prefer the `useStatusBarItems(prefix, items[])` hook which handles auto-cleanup on unmount                                                                                                                                                                                                                                                                                                                                                |
| `useBottomPanelStore`   | `@/stores/bottom-panel-store`   | Adds dynamic tabs to the bottom panel                                                | `registerTab({ id, labelKey, icon, moduleKey, accentColor?, component, priority? })` / `unregisterModule(moduleKey)`                                                                                                                                                                                                                                                                                                                      |

> **Note**: `createCollectionPage` automatically handles registration in all these stores via the `useModuleShell` hook.

### Utility stores (read / write)

| Store                    | Import                           | Usefulness for modules                                                                                                                                                                                                                                                                                    |
| ------------------------ | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useViewStore`           | `@/stores/view-store`            | `viewMode` (`table` / `cards`), `toggleViewMode()` — persisted                                                                                                                                                                                                                                            |
| `useWorkspaceStore`      | `@/stores/workspace-store`       | `addRecent()`, `saveModuleContext()`, `getModuleContext()` — persistence of search/filters/sort between visits. `pinnedModules`, `focusMode`, `showBreadcrumbs`, `statusBarVisible`, `menuBarVisible`                                                                                                     |
| `useTabsStore`           | `@/stores/tabs-store`            | `addTab()`, `removeTab()`, `pinTab()`, `createGroup()`, `assignTabToGroup()` — desktop tab management. Coloured tab groups (9 colours). Navigation `goToNextTab()`, `goToPreviousTab()`, `goToLastTab()` (alt-tab). Restore `restoreLastClosedTab()`                                                      |
| `useThemeStore`          | `@/stores/theme-store`           | `theme`, `density`, `fontSize` — read to adapt rendering                                                                                                                                                                                                                                                  |
| `useAuthStore`           | `@/stores/auth-store`            | `user`, `isAuthenticated`, `isGuest()` — user info                                                                                                                                                                                                                                                        |
| `useCommandPaletteStore` | `@/stores/command-palette-store` | `open("commands")`, `toggle()` — open the palette programmatically. Modes: `default`, `commands`, `entities`, `tags`                                                                                                                                                                                      |
| `useHistoryStore`        | `@/stores/history-store`         | Undo/redo by module scope. Prefer the `useHistory()` hook which resolves the scope automatically                                                                                                                                                                                                          |
| `useFavoritesStore`      | `@/stores/favorites-store`       | `addFavorite(item)`, `removeFavorite(moduleId, entityId)`, `isFavorite(moduleId, entityId)`, `getFavoritesByModule(moduleId)`, `hydrate()` — cross-module favorites persisted via API (`/api/favorites`). Used by `FavoriteButton`                                                                        |
| `useProgressStore`       | `@/stores/progress-store`        | `streak`, `lastVisitDate`, `entitiesCreated`, `identificationsRun`, `entitiesByModule`, `modulesVisited`, `unlockedBadges`. Actions: `trackVisit(moduleKey)`, `trackEntityCreated(moduleKey)`, `trackIdentification()`. Debounced sync every 5s to `/api/progress`. Badges defined in `BADGE_DEFINITIONS` |

## 6. Accent colour system (`@/lib/accent-colors` + `@/contexts/platform-context`)

```typescript
// Constants
MUNIN_PRIMARY = 'hsl(262, 70%, 60%)'; // Violet — Atlas modules
HUGIN_PRIMARY = 'hsl(160, 65%, 45%)'; // Emerald — Lab modules

// Platform map
PLATFORMS = {
  munin: { accent: MUNIN_PRIMARY, Background: DotsBackground },
  hugin: { accent: HUGIN_PRIMARY, Background: GridsBackground },
};

// System pages — no platform, neutral accent
// getAccentForPath() returns null for system routes (/, /settings, /profile, etc.)
// ModuleLayout uses hsl(var(--foreground)) as neutral accent when there is no PlatformProvider
```

**PlatformProvider** (`@/contexts/platform-context`): injected at the router level, each route group receives its platform:

```tsx
<Route path="/lab/*" element={<PlatformProvider platform="hugin">...</PlatformProvider>}>
<Route path="/atlas/*" element={<PlatformProvider platform="munin">...</PlatformProvider>}>
// System routes (/settings, /profile): no PlatformProvider → neutral accent
```

`usePlatform()`: returns `'munin' | 'hugin' | null`. `ModuleLayout` reads this context to automatically derive the accent color and background. Without a platform (system pages), `--module-accent` equals `hsl(var(--foreground))` — neutral accent without brand colour.

`getAccentForPath(path)`: returns `string | null`. Returns `null` for system routes — shell components (tab bar, status bar, activity bar, title bar) then display a neutral style (muted/foreground) instead of a coloured stripe.

**Two distinct rules for colour in the shell:**

| Element type                                      | Rule                                                                                     | Examples                                                                               |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Navigation indicator** — "where I am"           | Follows the **active** module via `getAccentForPath()`; neutral (`null`) on system pages | Active tab, status bar stripe, activity bar dot                                        |
| **Element owned by a module** — "who I belong to" | **Intrinsic** colour fixed at `register()`; does not change with navigation              | Menu bar "Atlas" = violet, bottom panel "Gram Overview" = violet, "Activity" = neutral |

When a module registers a panel (bottom panel, toolbar, filters), it passes its `accentColor` to the store — this colour is permanent. Navigation indicators, on the other hand, change dynamically based on the active route.

The CSS variables (`--module-accent`, `--module-accent-subtle`, `--module-accent-muted`) are set on the root container. All child components (Input focus, Button, SidebarSection icons, etc.) adapt automatically.

## 7. Icon system (`@/lib/module-icons`)

`MODULE_ICONS_MAP`: dictionary `string → LucideIcon`. `getModuleIcon(name)` returns the icon or `HelpCircle` if unknown.

Available icons (non-exhaustive): `bug`, `leaf`, `dna`, `flask-conical`, `microscope`, `test-tube`, `brain`, `sprout`, `shield`, `shield-check`, `syringe`, `pill`, `activity`, `heart`, `message-circle`, `headset`, `mail`, `bell`, `contact-round`, `database`, `filter`, `home`, `book-open`, `file`, `notebook-pen`, `sticky-note`, `settings`, `share-2`, `life-buoy`, `package`, `zap`, `clock`, `keyboard`, `user`, `users`, `sun`, `moon`, `languages`, `coffee`, `monitor`, `sparkles`, `calendar`, `calendar-check`, `layout-dashboard`, `bar-chart-3`, `presentation`.

To add an icon: add it to `MODULE_ICONS_MAP` (`src/lib/module-icons.ts`).

## 8. Backgrounds (`@/components/common`)

| Component            | Usage                            | Context                              |
| -------------------- | -------------------------------- | ------------------------------------ |
| `SparklesBackground` | Animated particles (tsParticles) | Landing, 404, errors                 |
| `DotsBackground`     | Dot grid                         | Atlas modules, `ModuleLayout` (auto) |
| `GridsBackground`    | Line grid                        | Lab modules, dashboards, settings    |

All are theme-aware and `pointer-events-none`.

## 9. Utility hooks

| Hook                                                            | Import                            | Description                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useModuleShell(options)`                                       | `@/hooks`                         | Complete shell integration: stores (detail, toolbar, filters), persistence, tabs, recents, media query, accent CSS vars. Used internally by `CollectionLayout`                                                                                                                                                |
| `useDraftForm<T>(options)`                                      | `@/hooks/use-draft-form`          | Unified form hook: React Hook Form + Zod + auto-persistence of the draft. Replaces `useState` + `useFormDraft` in editors. Options: `moduleKey`, `schema`, `defaults`, `entityValues?`, `transientFields?`. Returns `{ form, clearDraft }`. Draft is saved automatically on unmount, cleared on submit/cancel |
| `useStatusBarItems(prefix, items[])`                            | `@/hooks`                         | Registers status bar items, auto-cleanup on unmount                                                                                                                                                                                                                                                           |
| `useSelection<T>(items, { maxSelection?, onSelectionChange? })` | `@/hooks`                         | Multi-selection mode: `selectedIds`, `toggleSelection`, `selectAll`, `clearSelection`, `isMaxReached`                                                                                                                                                                                                         |
| `useDensity()`                                                  | `@/hooks`                         | Density-aware CSS classes (compact/normal/comfortable)                                                                                                                                                                                                                                                        |
| `useModuleLayout()`                                             | `@/components/modules/layout`     | Context of the parent `ModuleLayout`                                                                                                                                                                                                                                                                          |
| `useModuleContext(path)`                                        | `@/hooks`                         | Restores module context (scroll, filters, selection) from the workspace store                                                                                                                                                                                                                                 |
| `useKeyboardShortcuts(shortcuts[])`                             | `@/hooks`                         | Registers keyboard shortcuts                                                                                                                                                                                                                                                                                  |
| `useHistory(options?)`                                          | `@/hooks/use-history`             | Undo/redo for modules. Resolves the scope automatically from the active route. Returns `{ pushCommand, undo, redo, canUndo, canRedo, entries, pointer, clear }`. Use `pushCommand({ labelKey, icon?, execute, undo })` to register an undoable action                                                         |
| `useActivityLog()`                                              | `@/hooks/use-activity-log`        | Activity log in the bottom panel. Returns `{ log }`. Use `log({ type, message, icon?, accentColor? })` to register an entry. Types: `navigation`, `action`, `data`, `system`. Use `t('activity.module.action')` for the message                                                                               |
| `useGlobalSearch(query)`                                        | `@/hooks`                         | Federated search across all modules                                                                                                                                                                                                                                                                           |
| `useOptimisticMutation<TData, TVariables>`                      | `@/hooks/use-optimistic-mutation` | Wraps mutations with optimistic cache + rollback. Used by all CRUD modules (create, update, delete)                                                                                                                                                                                                           |
| `useRetryFeedback`                                              | `@/hooks/use-retry-feedback`      | Retry with toast feedback. Hooked into collection-layout error state                                                                                                                                                                                                                                          |
| `useSmartTips`                                                  | `@/hooks/use-smart-tips`          | Conditional tips per module. Declare `tips` in `ModuleDefinition` with `condition()`. One tip per session, contextual to the active module                                                                                                                                                                    |
| `useOfflineStatus`                                              | `@/hooks/use-offline-status`      | Returns `{ isOnline, pendingCount }`. Indicator in the status bar                                                                                                                                                                                                                                             |
| `toast({ variant, title, description })`                        | `@/hooks`                         | Toast notifications                                                                                                                                                                                                                                                                                           |

## 10. Shared types (`@/components/modules/types`)

Reusable types for module component configuration:

```typescript
ColumnDef<T>; // { key, header, sortable?, width?, align?, render? }
SortConfig; // { key, direction: "asc" | "desc" }
FilterConfig; // { key, label, type: "select"|"multi-select"|"boolean"|"range", options?, icon? }
FilterOption; // { value, label, count? }
ActiveFilter; // { key, value: string | string[] | boolean | [number, number] }
StatItem; // { label, value, icon?, trend?, color? }
DetailField; // { key, label, type: "text"|"badge"|"list"|"code"|"boolean", icon?, group? }
CardConfig<T>; // { titleField, subtitleField?, badges?, descriptionField?, infoFields? }
CardFieldConfig<T>; // { key, label?, fullLabel?, render? }
ViewMode; // "table" | "cards"
```

## 11. Menu primitives (`@/components/common/menu/menu-primitives`)

Generic components for building menus and sub-menus in the title bar and dropdowns. Used by the Atlas, Lab, View menus, and any future menu.

| Component       | Props                                                                          | Description                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MenuItem`      | `children`, `onClick?`, `isActive?`, `disabled?`, `className?`, `accentColor?` | Clickable menu item. Highlight on hover, active state, disabled support                                                                                                                 |
| `MenuSeparator` | —                                                                              | Horizontal separator line                                                                                                                                                               |
| `MenuSubMenu`   | `label`, `icon?`, `children`                                                   | **Nested sub-menu with hover-to-open.** Opens on hover, positions itself automatically to the right or left depending on available space. Supports nesting (sub-menu inside a sub-menu) |

**Usage:**

```tsx
import { MenuItem, MenuSubMenu, MenuSeparator } from '@/components/common/menu/menu-primitives';

<MenuSubMenu label="Sciences">
  <MenuItem onClick={() => nav('/atlas/bacteriology')}>Bacteriology</MenuItem>
  <MenuItem onClick={() => nav('/atlas/mycology')}>Mycology</MenuItem>
  <MenuSubMenu label="Advanced">
    <MenuItem>Phylogeny</MenuItem>
  </MenuSubMenu>
</MenuSubMenu>;
```

**Technical detail**: `MenuSubMenu` renders its content in a **portal to `<body>`** via the internal `SubMenuPortal` component. This is necessary because `backdrop-filter` (glass effect) on an element nested inside a parent that already has `backdrop-filter` creates an isolated stacking context in the browser — blur does not apply correctly. The portal ensures the sub-menu has the same glass rendering as the parent menu. A 100ms timer bridges the trigger and the portal panel when the mouse crosses the gap.

---

## 12. Authentication services (`auth/`)

Core services available to the entire platform. Do not re-implement.

### Authentication and sessions

| Endpoint                    | Description                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/login`          | Email + password login. Supports optional `mfaCode` and `recoveryCode` if MFA is active. Returns `{ mfaRequired: true }` if MFA is active and code is absent. |
| `POST /auth/register`       | Local registration (email, password, firstName, lastName).                                                                                                    |
| `POST /auth/refresh`        | Access token refresh via refresh cookie.                                                                                                                      |
| `POST /auth/logout`         | Invalidation of the current session.                                                                                                                          |
| `GET /auth/sessions`        | List of the user's active sessions.                                                                                                                           |
| `DELETE /auth/sessions/:id` | Session revocation.                                                                                                                                           |

### MFA / Two-factor authentication (TOTP — RFC 6238)

AES-256-GCM encrypted keys. Replay protection via Redis (90s window).

| Endpoint                                   | Description                                                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `POST /auth/mfa/setup`                     | Generates the TOTP secret + QR code. Returns `{ secret, qrCodeUrl, otpauthUrl }`.                           |
| `POST /auth/mfa/enable`                    | Activates MFA after verification of the first TOTP code. Returns the **8 recovery codes** (single display). |
| `GET /auth/mfa/recovery-codes`             | Number of unused recovery codes.                                                                            |
| `POST /auth/mfa/recovery-codes/regenerate` | Regenerates the codes (TOTP code required).                                                                 |
| `DELETE /auth/mfa`                         | Disables MFA (password + TOTP code required).                                                               |

### Available guards

| Guard            | Import                         | Usage                                                                                |
| ---------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| `JwtAuthGuard`   | `src/auth/jwt-auth.guard`      | Verifies the JWT. Apply to all authenticated routes.                                 |
| `DenyGuestGuard` | `src/auth/deny-guest.guard`    | Blocks the `GUEST` role. After `JwtAuthGuard`.                                       |
| `RolesGuard`     | `src/auth/roles.guard`         | Verifies one or more roles. With `@Roles(UserRole.SITE_ADMIN)`.                      |
| `PoliciesGuard`  | `src/auth/casl/policies.guard` | Granular CASL permissions. With `@CheckPolicies(a => a.can(Action.Read, 'Budget'))`. |

### User roles (`UserRole`)

`GUEST` → `USER` → `SITE_ADMIN` (GitHub-Enterprise pattern, AgDR-LOCAL-0001 —
the `STUDENT`/`PROFESSIONAL` four-value enum was explicitly rejected). The PRO
subscription tier (`RequiresProTierGuard`) is an orthogonal entitlement, **not**
a `UserRole`.

| Role         | CASL permissions (CaslAbilityFactory)                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_ADMIN` | `Manage all` — full cross-owner access (OLS staff).                                                                                                                                      |
| `USER`       | Owner-scoped CRUD of own resources (Budget, Inventory, StorageLocation, Supplier, …); CRUD own Organization (seat management is `SITE_ADMIN`); Read/Update own User; CRUD SupportTicket. |
| `GUEST`      | Read Organization only — no creates.                                                                                                                                                     |
