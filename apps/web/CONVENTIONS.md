# OLS Frontend — Conventions

Source of truth for the mandatory rules and conventions of the OLS frontend. For practical guides, tutorials and the resource catalog, see the `docs/` tree.

---

## Git & Workflow

> See the Git & Workflow rules in the [root AGENTS.md](../../AGENTS.md).

---

## Stack

Stack: see [README.md](README.md#stack).

---

## Architecture

### Core / Module separation

Like VS Code: the core provides the environment (sidebar, panels, tabs, command palette, toolbar, etc.) and modules plug content into it via a standardized `ModuleDefinition` contract.

**Fundamental rule**: the core NEVER references a module by name. It reads the central registry (`src/lib/module-registry/`).

**Adding a module = creating files in `src/features/{module}/` + registering in `src/lib/module-registry/index.ts`.** No other core file to modify.

### File structure

```
src/
  api/                    -- native fetch client (AgDR-0052), API factories (module-api-factory.ts)
  components/
    ui/                   -- shadcn/ui primitives (Button, Card, Dialog, etc.)
    common/               -- IDE shell (sidebar, tabs, command palette, navigation bar, title bar, etc.)
    modules/              -- Module framework (layouts, shared components)
      layout/             -- CollectionLayout, SectionsLayout, module-header, etc.
      shared/             -- DataTable, FilterPanel, ModuleContextBar, etc.
  features/               -- Functional domains (3 categories — see § Feature categories)
  hooks/                  -- Shared hooks + factories (create-module-hooks.ts)
  lib/
    module-registry/      -- ModuleDefinition types + singleton registry
    logger.ts             -- Centralized logger
    accent-colors.ts      -- Accent colors per platform
    create-collection-page.tsx -- Page factory for collection modules
  stores/                 -- Zustand stores (editor-groups, tabs, sidebar, panels, theme, etc.)
  i18n/                   -- Translations (runtime: `public/locales/{en,fr}/common.json`; i18next config in `src/i18n/`)
  router/                 -- Routes (generated dynamically from the registry)
```

### Feature categories

Three categories coexist in `src/features/` following the [Bulletproof React](https://github.com/alan2207/bulletproof-react) principle (source: EBSE guide `folder-structure.json`):

| Category                          | Files present                                                     | Examples                                   | Description                                                                   |
| --------------------------------- | ----------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| **Registered module** (lab/atlas) | `definition.ts` + `page.tsx` + `api.ts` + `hooks.ts` + `types.ts` | `bacteriology`, `contacts`, `organization` | Registered in module-registry; gets route, hub, command palette automatically |
| **System page**                   | `page.tsx` (without `definition.ts`)                              | `profile`, `settings`                      | Direct route; system platform (neutral accent); no lab/atlas hub              |
| **Service domain**                | `api.ts` + `hooks.ts` + `types.ts` (without `page.tsx`)           | `auth`, `collections`                      | Shared logic consumed by other features; no route of its own                  |

Only the **registered module** category requires `definition.ts` and a registration in the module-registry.

### Key patterns

> Full catalog of patterns and resources: see [module-creation-guide.md](../../docs/tutorials/module-creation-guide.md)

---

## Imports

Import order enforced by `eslint-plugin-simple-import-sort` + `import/first`, `import/newline-after-import`, `import/no-duplicates`. **5 groups**, separated by a blank line:

```typescript
// 1. Node builtins (node:fs, node:path, etc.)
// 2. React + third-party libraries (react, zustand, @tanstack, etc.)
// 3. Internal @/ imports (alias to src/)
// 4. Relative imports (./, ../)
// 5. Styles (.css)
```

ESLint warns if the order is incorrect — `pnpm lint:fix` fixes it automatically.

---

## General conventions

Apply everywhere — both to the core and to modules.

1. **File size** — ESLint `max-lines` at **400 lines** (warn). Test, config and generated files are exempted.
2. **i18n** — All strings via `t('key')`, never hardcoded text in the JSX. ESLint enforces it.
3. **i18n type safety** — Two rules:
   - **Forbidden**: building keys by interpolation ``t(`${prefix}.key`)``. Use helper functions with an exhaustive `switch` instead (see `types.ts` of each feature).
   - **Allowed**: passing literal keys via config objects (`labelKey: 'module.key'`), provided the keys are added manually in the JSON (`keepRemoved: true` prevents their purge on extraction).
4. **Strict TypeScript** — No `any`. Type all props and returns.
5. **Logger** — Use `logger` from `@/lib/logger.ts`, never `console.*` directly.
6. **Search param** — Always `query` as the search parameter name (not `q` or anything else).
7. **Reusable components** — Use `@/components/ui` (primitives) and `@/components/modules/shared` (module framework) (SWEBOK §1.4).
8. **Path alias** — `@/` maps to `src/`.
9. **i18n extraction** — Run `pnpm i18n:extract` after adding `t()` keys. Static keys are extracted automatically. Keys passed by indirection (config objects with `labelKey`) must be added manually in the JSON — `keepRemoved: true` in the parser config guarantees they will not be purged.
10. **Tests** — See the [Tests](#tests) section for the reference docs and the technical setup. Command: `pnpm test:coverage`.
11. **Formatting** — Prettier formats the code. Config in `.prettierrc`. Manual command: `pnpm format`. CI checks formatting via `pnpm format:check`. Never commit badly formatted code.
12. **Verification after modification** — Before committing, always verify: `pnpm build` (TypeScript + Vite), `pnpm lint` and `pnpm format:check`. Never commit code that does not compile or that breaks existing tests.
13. **Error Boundary** — Each module route is wrapped by an `ErrorBoundary` in the router. No need to add one manually.
14. **Permissions** — `useModuleAccessStore` manages access to modules. `filterAccessibleModules()` in `registry.ts` filters modules by access. Already wired into the hub, command palette, search and quick shortcuts.
15. **What's New** — `WhatsNewModal` in `app-shell.tsx` is displayed once per version. Content in `whats-new-content.tsx`. Findable in Settings > About and the command palette.

---

## Types generated from the API

The types corresponding to backend enums are generated from the OpenAPI schema. Single source of truth: the Prisma enums (defined in `schema.prisma`).

- **Source schema**: `apps/api/docs/openapi.json` (exported from `/api/v1/api-json`)
- **Generated client**: `src/api/generated/` (orval, AgDR-0080) — DO NOT MODIFY MANUALLY
- **Re-exports**: `src/api/generated/enums.ts` — semantic aliases over the orval enums
- **Runtime values**: `src/api/generated/enum-values.ts` — `as const` arrays for Zod schemas + compile-time type-checks

### Workflow

> Type generation workflow: see [module-creation-guide.md](../../docs/tutorials/module-creation-guide.md)

### Rules

1. **Backend enums** (values with business effect) MUST be imported from `@/api/generated/enums`, never hardcoded as a union type
2. Each `features/{module}/types.ts` re-exports its enums: `export type { GramStatus } from '@/api/generated/enums'`
3. Zod schemas for enums use the arrays from `@/api/generated/enum-values.ts`
4. Frontend-only types (`BiochemKey`, UI stores/registry types) stay in their respective files
5. After modifying a backend enum, re-run the workflow above

### Labels (values without business effect)

Fields whose value does not drive backend logic (types, categories, units) use the generic **label system** instead of enums:

- **Type in `types.ts`**: `string` (not a union type)
- **Zod schema**: `z.string().min(1)` (not `z.enum()`)
- **Component**: `<LabelSelect module="..." category="..." />` from `@/components/modules/shared` — displays system + user values, with a "+" button to add more
- **API**: `GET /api/labels/{module}/{category}` to list, `POST` to create
- **Never** a string comparison on a label in the frontend code

---

## Core conventions

When modifying the IDE shell (sidebar, panels, tabs, command palette, toolbar, stores, etc.).

- **Registry only** — Never reference a module by name in the core. Use `registry.getByRoute()`, `registry.getById()`, `registry.getBySegment()`, `registry.getSearchProviders()`, etc.
- **Labels / icons / routes** — Always from `ModuleDefinition`, never hardcoded maps.
- **New platform services** — In `src/lib/` (logic) or `src/components/common/` (UI).
- **Stores** — `use{Domain}Store` pattern (e.g., `useThemeStore`, `useWorkspaceStore`), in `src/stores/`.
- **Shared hooks** — In `src/hooks/`.
- **Factories for modules** — In `src/hooks/create-*` or `src/lib/create-*`.

---

## Module conventions

When creating or modifying a **registered module** (lab/atlas) in `src/features/{module}/`. For system pages and service domains, see [Feature categories](#feature-categories).

### Isolation rule

A module NEVER touches core files. If you need to modify the core, it's a platform improvement, not module work.

### Mandatory contract

Every **registered module** MUST have a `definition.ts` that exports a `ModuleDefinition` object and be registered in `src/lib/module-registry/index.ts`.

Mandatory fields of `ModuleDefinition`:

- `id` — unique frontend identifier (e.g., `'bacteriology'`)
- `moduleKey` — key of the backend catalog (e.g., `'MUNIN_BACTERIO'`), must match the module key in the Prisma seed / module catalogue
- `translationKey` — i18n key for the title (e.g., `'bacteriology.title'`)
- `descriptionKey` — i18n key for the hub description (e.g., `'bacteriology.description'`)
- `icon`, `accentColor`, `platform`, `route`

### Source of truth: registry vs catalog

The **frontend registry** (`definition.ts`) is the source of truth for display metadata (icon, route, title, description). The **backend catalog** (Prisma seed / API `/api/modules`) is the source of truth for business logic (price, access, locking).

The `useHubModules` hook merges the two: for an implemented module, it reads the registry; for a non-implemented module, it falls back on the API. Hub pages, mega-menus and menus use this hook — never `useModulesByType` directly.

### Admin view (optional)

A module can declare an admin view via `adminView` in `ModuleDefinition`. If the user is ADMIN, the router automatically renders `adminView` instead of the user view. No separate route, no admin hub — it's the same module, the same URL, but a different view.

- `adminView?: LazyExoticComponent` — lazy-loaded component of the admin view
- Admin pages (`admin-page.tsx`) live in `features/{module}/`
- The switch is automatic in the router via `AdminViewSwitch`

### Guest access (optional)

A module can allow guest users (not registered) to browse in read-only mode via `guestAccess` in `ModuleDefinition`:

- `guestAccess?: 'none' | 'read'` — default `'none'` (module locked for guests)
- If `'read'`, the module is accessible to guests but in read-only mode

**Module side**: use the `useGuestGuard()` hook to adapt the UI:

```tsx
import { useGuestGuard } from '@/hooks';

function MyModulePage() {
  const { canWrite, isReadOnly } = useGuestGuard();
  // canWrite = false for guests → hide create/edit/delete buttons
  // isReadOnly = true for guests → disable the forms
}
```

**What is automatic** (no module code required):

- `GuestModuleGuard` in the router redirects guests to the hub if `guestAccess !== 'read'`
- Hub pages, mega-menus and menus show a lock on modules without `guestAccess: 'read'`
- The backend blocks all writes via `@DenyGuest` (returns 403)
- The read endpoints of `AbstractOwnedCrudController` return empty for guests

**What the module must do** (if `guestAccess: 'read'`):

- Hide write buttons with `canWrite` (create, edit, delete)
- Disable forms with `isReadOnly` if relevant

### Navigable sections (optional)

- `sections?: ModuleSection[]` — Sections exposed in the command palette for modules using `SectionsLayout`. The palette discovers them automatically via `registry.getSections()` and navigates to `/{route}#{sectionId}`. The layout scrolls automatically via the URL hash. Zero page-side work: declaring the sections in `definition.ts` is enough.

```typescript
sections: [
  { id: 'dilution', icon: 'droplets', labelKey: 'biotools.dilution.title', keywords: ['c1v1', 'volume'] },
],
```

### Guided tour (optional)

- `tour?: TourStep[]` — Steps for the module's guided tour. Each module can contribute steps triggered automatically on the first visit. Steps use `data-tour="..."` attributes as selectors (stable, grep-able). i18n keys: `{module}.tour.{step}.title` / `{module}.tour.{step}.description`.

### What is automatic

Once `definition.ts` is registered, the module automatically gets:

- Route in the router
- Navigation in the command palette
- Label in the breadcrumbs
- Shortcut in the dashboard's Quick Shortcuts widget
- Appearance in the corresponding Atlas/Lab hub (via `useHubModules`)
- If `adminView` is present: admin view displayed automatically for ADMINs
- If `guestAccess: 'read'` is present: module accessible in read-only mode for guests (otherwise locked with a lock icon)
- If `entityActions` is configured in `createCollectionPage`: `EntityActionsBar` displayed at the top of the detail panel (annotations, collections, favorite/pin). CRUD actions (edit, delete) stay at the bottom via the `actions` prop of `DetailPanelContent`
- Lifecycle hooks (`onActivate`/`onDeactivate`) called automatically via `ModuleLifecycleWrapper` in the router

The other shell integrations (status bar, title bar, filters, detail, search, commands, widgets, etc.) are opt-in — see the "Shell extension points" section in the [Module creation guide](../../docs/tutorials/module-creation-guide.md#5-points-dextension-shell).

---

### Platforms

Each module belongs to a platform that determines its accent color and its background. Derived automatically from `PlatformProvider` — no prop to pass. Other platforms can be added if needed (enrich `PLATFORMS` in `accent-colors.ts` + add a `PlatformProvider` in the router).

| Platform    | Accent                             | Background        | Examples                                            |
| ----------- | ---------------------------------- | ----------------- | --------------------------------------------------- |
| Munin Atlas | Violet `hsl(262, 70%, 60%)`        | `DotsBackground`  | Bacteriology, Mycology                              |
| Hugin Lab   | Emerald `hsl(160, 65%, 45%)`       | `GridsBackground` | Contacts, Notes, QuickShare, Support, Organizations |
| System      | Neutral (`hsl(var(--foreground))`) | —                 | Settings, Profile, Home, Workspace                  |

System pages have **no platform** (`PlatformProvider` absent) and use a neutral accent derived from `--foreground`. In the shell (tab bar, status bar, activity bar, title bar), system elements display no accent color — they stay in a neutral style (muted/foreground). This visually distinguishes "I'm in the shell" vs "I'm in a module".

### Layouts

Every module's **page shape** is one of five paradigms (paved axis AgDR-0230, applied by AgDR-LOCAL-0034), each realised by a shell-blessed layout factory — declare the config, the shell derives the chrome / placement / persistence (registry contract, AgDR-LOCAL-0004). The backend architecture type (Science, CRUD owned, System) does not impact the frontend — see `apps/api/CONVENTIONS.md` (NestJS).

| Paradigm / Layout          | Factory / Component                                         | When to use it                                                 | Examples                                 |
| -------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------- |
| **Collection**             | `createCollectionPage()`                                    | A list of entities (table / cards / detail / filters)          | Bacteriology, Contacts, QuickShare       |
| **System feed**            | `createCollectionPage({ collection: { views: ['feed'] } })` | A reverse-chron aggregator stream (no table)                   | Notifications                            |
| **Custom-view collection** | `createCollectionPage()` + `registerView`                   | A collection plus a bespoke view (tree, plate grid)            | Phylogeny, Microplate                    |
| **Master-detail / comm**   | `createMasterDetailPage()`                                  | Always-visible master list + live detail/thread + modal create | Chat, Mail                               |
| **Calculator / Config**    | `<SectionsLayout>`                                          | Stateless sections / config with TOC + search                  | Settings, Profile, BioTools, Buffer-calc |

> **Bottom-panel tabs** (AgDR-LOCAL-0026): declare a module's _static_ informational tabs on `ModuleDefinition.bottomPanelTabs` (declarative — the default); `useBottomPanelStore.registerTab` is reserved for _runtime/contextual_ tabs whose lifecycle is not statically known (e.g. the selection-driven comparison tab). A `context: 'selection'` tab is opened by its action only, never listed as a standalone opener.

**Options of `createCollectionPage`** (everything is optional except `columns` + `renderDetail`):

- `renderEditor` — create/edit form
- `onItemClick` — callback on item click (drill-down instead of opening the detail)
- `identification` — identification tab (science modules)
- `filters` — filter panel
- `computeStats` — statistics bar
- `exportConfig` — CSV export
- `comparison` — entity comparison
- `entityActions.renderFavoriteAction` — custom favorite/pin button in the EntityActionsBar (for modules with a backend toggle)

### Actions in the detail panel — top / bottom convention

The detail panel has **two action zones** with distinct responsibilities:

| Zone       | Component                           | Content                                | Responsibility                    |
| ---------- | ----------------------------------- | -------------------------------------- | --------------------------------- |
| **Top**    | `EntityActionsBar`                  | Annotations, Collections, Favorite/Pin | Entity enrichment (cross-cutting) |
| **Bottom** | `DetailPanelContent` prop `actions` | Delete                                 | Module-specific CRUD              |

**Rules**:

- The favorite/pin button is **always at the top** (EntityActionsBar), never at the bottom
- For modules with a backend toggle (contacts, notes): use `entityActions.renderFavoriteAction` which injects a custom component (`ContactFavoriteAction`, `NotePinAction`) into the favorite slot of the EntityActionsBar
- For modules without a backend favorite (bacteriology, mycology): use `entityActions.favorite: true` which renders the client-store `FavoriteButton` by default
- The bottom actions contain **only** Delete — no favorite, no pin, no Edit button
- **Inline editing**: detail panel fields are directly editable (Notion-like). No "Edit" button nor separate editor panel. Auto-save on blur via `useInlineAutoSave` + components `InlineText`, `InlineTextarea`, etc. Migrated modules use `hasEdit: false` in their `createCollectionPage` config

### Drill-down pattern (collection → sub-collection)

When a module has nested entities (e.g., Organization → Members), use a child route that renders a `CollectionLayout` with `useParams()` to retrieve the parent ID:

```
/lab/organization         → list of orgs (CollectionLayout, onItemClick → navigate)
/lab/organization/:id     → list of members (CollectionLayout, useParams for orgId)
```

- The parent page uses `onItemClick` to navigate to the child route instead of opening the detail panel
- The child route is declared in `definition.ts` via `route.children`
- The breadcrumb is built automatically via the registry

**Reference**: `features/organization/` (page.tsx → components/members-page.tsx)

**References**: `features/bacteriology/` (Atlas collection), `features/contacts/` (Lab collection), `features/settings/` (config)

---

## Module creation guide

> **IMPORTANT**: Consult the **[full Module creation guide](../../docs/tutorials/module-creation-guide.md)** in the `docs/` tree. This guide contains the step-by-step tutorial, the code examples, the exhaustive catalog of all platform resources (components, layouts, factories, stores, hooks, types), and the checklists. It is the single reference for creating a new module — read it in full before starting.

---

## Mandatory UI reuse

**Reuse ladder — apply in order before writing any UI (`Use → Extend → Create`):**

1. **Use** — consult the [resource catalog](../../docs/reference/platform-catalog.md) first. If a factory, a layout, or a shared component covers the need, use it as-is.
2. **Extend** — if the abstraction does not fully cover the need, extend its **config** (a new prop, a new slot). **Never wrap the output of a factory or a layout** — a wrapper around `createCollectionPage` / a layout re-introduces exactly the per-module shell coupling the factory exists to remove, and escapes the registry contract (AgDR-LOCAL-0004). Add the prop/slot to the factory instead.
3. **Create** — if nothing exists, create a generic component in `shared/`, document it in the catalog, then use it. A component that benefits only one module is a warning signal.

Recurring visual patterns MUST use the shared components from `@/components/modules/shared/` and `@/components/ui/`.

- **Forbidden**: hardcoding Tailwind classes for a pattern that already exists as a shared component (empty state, loading skeleton, form field, detail section, etc.)
- **Forbidden**: using a raw HTML `<textarea>`. Always use `<Textarea>` from `@/components/ui` (native spellcheck included). For long-text fields, add `<AiCorrectionButton>` from `@/components/modules/shared` (AI correction via the self-hosted EU LLM (AgDR-0206)). Exception: technical fields (JSON, code) with `spellCheck={false}`.
- **Forbidden**: using the HTML `title` attribute for tooltips. Always use `<Tooltip>` / `<TooltipTrigger>` / `<TooltipContent>` from `@/components/ui` (or `<IconButtonWithTooltip>` for icon buttons). Use the Radix default for `delayDuration` (700ms).
- **Forbidden**: using `navigator.clipboard.writeText()` directly. Always use `clipboard.copy()` from `@/lib/clipboard.ts`
- `EntityActionsBar` for enrichment actions at the top of the detail panel (annotations, collections, favorite/pin)
- `AnnotationPanel` for inline annotations
- `AddToCollectionDialog` for adding to a collection
- `FavoriteButton` for the favorite toggle (client store, science modules). For modules with a backend toggle, use `renderFavoriteAction` in `entityActions`
- `ModuleLink` for clickable cross-module references (e.g., location in an inventory item). Props: `to` (route), `entityId` (optional — auto-opens the detail via `?selected=ID`). Uses `stopPropagation` so as not to trigger the table row click. Convention: short code in the table, full name in the detail panel.
- `LabelSelect` for DB label-type fields (not the Prisma enums). Props: `module`, `category`, `value`, `onChange`. Displays system + user values with a "+" button to add more.
- **If the component does not exist**: create it in `shared/`, document it in the [resource catalog](../../docs/reference/platform-catalog.md), then use it
- **Reference**: full catalog in `../../docs/reference/platform-catalog.md`

---

## Naming conventions

| Element            | Convention         | Example                                        |
| ------------------ | ------------------ | ---------------------------------------------- |
| Module folder      | kebab-case         | `features/my-module/`                          |
| Files              | kebab-case         | `my-entity-detail.tsx`                         |
| React components   | PascalCase         | `MyEntityDetail`                               |
| Hooks              | `use` prefix       | `useMyEntities`                                |
| Stores             | `use{Domain}Store` | `useThemeStore`                                |
| Factories          | `create{Thing}`    | `createCollectionPage`                         |
| Types / Interfaces | PascalCase         | `ModuleDefinition`, `CreateContactRequest`     |
| Constants          | UPPER_SNAKE_CASE   | `MUNIN_PRIMARY`                                |
| i18n keys          | `module.key`       | `contacts.title`, `contacts.searchPlaceholder` |
| Backend endpoint   | `/api/v1/{module}` | `/api/v1/contacts`                             |

---

## Design Direction

Design direction and rationale: see [design-direction.md](../../docs/explanation/design-direction.md). Below are the concrete usage rules.

### Surface tiers (DRY)

The design system uses two types of backgrounds, defined as `@utility` in `index.css`.

#### Layout surfaces — solid M3 gradient (`background-attachment: fixed`)

For permanent layout elements. Opaque gradient with M3 tones (primary→secondary→tertiary), synchronized to the viewport for a continuous gradient across the whole screen. **WCAG AA contrasts guaranteed by Material Design 3's HCT algorithm.**

| Utility        | Usage                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------- |
| `surface-low`  | Shell frame: title bar, activity bar, explorer sidebar, status bar — tone ~12 (dark)            |
| `surface-high` | Module chrome: tab bar, toolbar row, primary/secondary sidebars, bottom panel — tone ~17 (dark) |

#### Glass effects — semi-transparent + backdrop-blur

For **floating/overlay elements and interactive components only**. Never for layout nor static content (cards, content zones → `bg-card`). Never write `bg-{token}/XX backdrop-blur-*` inline — use the corresponding tier.

| Utility               | Render                                | Usage                                                                                                                                                                                                                                 |
| --------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `glass-overlay`       | `card/80 blur(32px) saturate(1.3)`    | **Scrimmed** Tier-3 overlays only: modals/dialogs, sheets, drawers, command palette (AgDR-0037)                                                                                                                                       |
| `glass-card`          | `card/70 blur(32px) saturate(1.3)`    | Elevated cards (auth forms, hero/content cards) — NOT modals (those are overlays → `glass-overlay`)                                                                                                                                   |
| `glass-popover`       | `popover/80 blur(32px) saturate(1.3)` | **All no-scrim floating menus**: dropdowns, menu-bar, mega-menu, context menus, popovers (AgDR-0037 Tier-4). Opacity (80%) is **derived from WCAG 1.4.3** — the min keeping menu text ≥ AA over the worst backdrop, not a feel value. |
| `glass-popover-dense` | `popover/95 blur(32px) saturate(1.3)` | Tooltips, AI corrections                                                                                                                                                                                                              |
| `glass-frosted`       | `background/80 blur(4px)`             | Outline buttons, checkboxes, modal overlays                                                                                                                                                                                           |
| `glass-muted`         | `muted/40 blur(4px)`                  | Widget handles, small interactive buttons                                                                                                                                                                                             |
| `scrim-heavy`         | `black/60 blur(4px)`                  | Full-screen modals (session limit)                                                                                                                                                                                                    |
| `scrim`               | `black/40 blur(4px)`                  | Drawers, mobile menus                                                                                                                                                                                                                 |
| `scrim-light`         | `black/20 blur(4px)`                  | Subtle overlays (sidebar peek)                                                                                                                                                                                                        |

**Rule**: `surface-low`/`surface-high` for layout, `bg-card` for static content, `bg-field` for form controls (inputs / textareas / selects — transparent, M3 _outlined_ text-field model; the field is defined by its outline, not a fill), `glass-*` for overlays and interactive components.

**Allowed inline exceptions**: thematic colors (colored banners like `bg-blue-500/10`). Inline `backdrop-blur-*` is **not** allowed — it is enforced against by `ols-ds/restrict-backdrop-blur` (AgDR-LOCAL-0017 closed glass catalogue): small interactive / floating buttons use `glass-muted`, frosted outline buttons use `glass-frosted`. Marketing (`pages/landing/**`) is exempt.

### Components

- Button variants: `default`, `glass`, `outline`, `ghost`, `link`
- Card variants: `default`, `glass`, `elevated`, `outline`
- Static icons (hardcoded in the JSX): direct import `import { Search } from 'lucide-react'` → `<Search className="w-5 h-5" strokeWidth={1.5} />`
- Dynamic icons (name coming from a store, config or API): `<DynamicIcon name={iconName} className="w-5 h-5" />` (`@/components/ui/dynamic-icon`)
- **Forbidden**: a manual string→component registry. `DynamicIcon` handles lazy loading and caching automatically via `lucide-react/dynamicIconImports`

### Icons — strict usage

Icons serve to identify an **action** or an **interactive element**, not to decorate labels.

**Where to use an icon**:

- Action buttons (submit, delete, send, navigation)
- Menu items with an action (modules in the sidebar, commands)
- Platform buttons (Munin Atlas, Hugin Lab in the title bar)
- Form fields (search icon, toggle)

**Where NOT to use an icon**:

- Section/category labels (GRAM, MORPHOLOGY, FAVORITES, Filters, Biochemical profile)
- Group headers in sidebars (ATLAS, LAB)
- Panel titles when the context is already clear

**Rule**: if removing the icon causes no ambiguity, it serves no purpose. An uppercase label is enough for a section.

### Accent color — strict usage

The accent color (`--module-accent` / `primary`) serves **only to indicate a state**: selected, active, or in-progress element. This is what keeps the interface subtle, minimalist and readable.

**Where to use the accent**:

- Active indicators (TOC sidebar, status bar label): `text-[var(--module-accent)]` or `bg-[var(--module-accent)]`
- Primary action buttons (submit, CTA): `bg-[var(--module-accent)] text-white`
- Focus rings: via `--color-ring` (automatic)
- Selection checks in menus: `text-[var(--module-accent)]`

**Where NOT to use the accent**:

- Pure decoration (borders, backgrounds, static icons)
- Body text or labels
- Non-interactive informational badges
- Selection chips/buttons (use the segmented style, see below)

**System pages**: `--module-accent` equals `hsl(var(--foreground))` (neutral). Selections and toggles remain visible but without a brand color.

### State badges — data

Badges displaying a data state (status, priority, membership, etc.) use **exclusively the semantic variants** of the `Badge` component:

| Semantics                | Variant       | Examples                    |
| ------------------------ | ------------- | --------------------------- |
| Positive / done / active | `success`     | ACTIVE, RESOLVED            |
| Attention / in progress  | `warning`     | IN_PROGRESS, INVITED        |
| Negative / critical      | `destructive` | SUSPENDED, CRITICAL         |
| Neutral / closed / low   | `secondary`   | CLOSED, LOW                 |
| Default / open           | `outline`     | OPEN, DEFAULT, roles, types |

**Forbidden**: hardcoded Tailwind color classes (`bg-blue-500/10 text-blue-400`) for data states. These colors do not follow the theme.

**Exceptions**:

- **Scientific classifications** (Gram, morphology, fungus type, molecule): dedicated variants with fixed colors — domain visual conventions.
- **User colors** (notes, annotations): dots chosen by the user — not states.
- **Type icons** (notifications): visual identification color per type.

### Selection chips — segmented style (DRY)

Selection/filter buttons use a **segmented** style: solid background when selected, bare text otherwise. Defined as `@utility` in `index.css`:

```tsx
<button className={cn('chip-base px-2.5 py-1 text-xs', selected ? 'chip-active' : 'chip-inactive')}>
```

| Utility         | Render                                                           |
| --------------- | ---------------------------------------------------------------- |
| `chip-base`     | `inline-flex items-center rounded-md font-medium transition-all` |
| `chip-active`   | `bg-primary text-primary-foreground shadow-sm`                   |
| `chip-inactive` | `text-muted-foreground hover:text-foreground`                    |

For colored variants (identification), `ToggleButton` supports `variant="positive"` (violet) and `variant="negative"` (pink).

**Never re-define these classes inline** — use the utilities.

### Switch toggles

- Toggle ON (system pages): `bg-primary` (theme's primary color)
- Toggle ON (module pages): `bg-[var(--module-accent)]`
- Toggle OFF: `bg-border`

### Active states — navigation vs selection

Two types of active states, two color treatments:

| Type                                                           | Background color                                | Examples                                                                                                   |
| -------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Persistent selection** (chosen state)                        | `bg-primary/10` (system pages) or module accent | Toggle ON, selected option, active tab, active card, active profile                                        |
| **Keyboard navigation/focus** (ephemeral)                      | `bg-muted`                                      | Hovered item in command palette, menu, dropdown                                                            |
| **Component with an accent indicator** (colored border/stripe) | `bg-muted/30`                                   | Sidebar tabs, toolbar actions — the background is neutral because the accent comes from the colored stripe |

**Rule**: if the element has no other colored indicator (border, accent icon), its active background must use `bg-primary/10` on system pages. If a colored stripe/border is already present, `bg-muted/30` is enough for the background.

### Color in the shell — two distinct rules

Shell elements use the accent color in two different ways depending on their nature:

| Element type                                      | Rule                                                                             | Source                                            | Examples                                                                                |
| ------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Navigation indicator** — "where I am"           | Follows the **active** module (changes as you navigate); neutral on system pages | `getAccentForPath(path)` → `string \| null`       | Active tab, status bar stripe, activity bar selection dot                               |
| **Element owned by a module** — "who I belong to" | **Intrinsic** color of the module that registered it; always the same            | `accentColor` passed to the store at `register()` | Title bar "Atlas" = violet, bottom panel "Gram Overview" = violet, "Activity" = neutral |

**Navigation indicators**: `getAccentForPath()` returns `null` for system routes → the component uses the `system-*` utilities (see next section) instead of a colored stripe.

**Owned elements**: the color is fixed at registration (`registerTab({ accentColor })`, `accentColor={MUNIN_PRIMARY}`) and does not change with navigation. A system panel (Activity, History) has no accent color.

### System colors (system pages)

When `getAccentForPath()` returns `null` (system pages) or for system-only components (`features/settings/`, `features/profile/`), use the `@utility system-*` defined in `index.css`. These utilities use the theme's `--color-primary` so that system pages reflect the theme chosen by the user. Single source of truth — **never hardcode opacities in the JSX**.

**Indicators** (bars, dots, badges, borders):

| Utility            | Usage                                                          |
| ------------------ | -------------------------------------------------------------- |
| `system-indicator` | Active 2px bars (activity bar, status bar stripe, TOC sidebar) |
| `system-dot`       | Selection dots (stacked, split, explorer, mobile)              |
| `system-border`    | Active borders (preset card, keybinding row, profile card)     |
| `system-ring`      | Active rings (avatar picker)                                   |
| `system-check`     | Check/active icons (preset card, density option)               |
| `system-text`      | Customized state text (keybinding row)                         |

**Backgrounds**:

| Utility            | Usage                                                                   |
| ------------------ | ----------------------------------------------------------------------- |
| `system-bg-subtle` | Subtle active background (active cards, recording state)                |
| `system-bg-badge`  | Textual badge background (the "Active" badge in the profile card)       |
| `bg-muted`         | Selected background (active tab, active item) — standard Tailwind token |
| `bg-muted/50`      | Hover background — standard Tailwind token                              |

**Rule**: the components in `features/settings/` and `features/profile/` are system-only. They use the `system-*` utilities directly, not `--module-accent`.

---

## Backgrounds (Aceternity UI)

| Background                      | Usage                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------- |
| `<SparklesBackground />`        | Auth (login, register), 404, error pages                                     |
| `<Sparkles density="subtle" />` | Login (`/login`), Register (`/register`)                                     |
| `<DotsBackground />`            | Munin Atlas catalog (`/atlas`), Atlas modules                                |
| `<GridsBackground />`           | Hugin Lab catalog (`/lab`), Lab modules, dashboards, settings, tables, forms |

---

## Don'ts

- **Shadows**: `shadow-sm` / `shadow-md` for static content. `shadow-lg` / `shadow-xl` only for floating elements (menus, modals, overlays, DND drag). Never use `shadow-lg` or higher on static content (cards, sections, headers).
- Emojis as icons
- Hardcoded text
- Excessive animations
- `bg-background` on pages with ElegantBackground/SubtleBackground
- `console.*` (use the logger)
- Hardcoding module names in core files (use the registry)
- i18n keys by interpolation ``t(`${prefix}.key`)`` (use helpers with `switch`)
- HTML `title=` for tooltips (use `<Tooltip>` from `@/components/ui`)

---

## Tests

Environment: **Vitest 4** + **React Testing Library** + **happy-dom**. Config in `vite.config.ts`, global setup in `src/test/setup.ts`. E2E: **Playwright** (config in `playwright.config.ts`, tests in `e2e/`).

### Reference docs

Any question about how to write a test, what to test, which query to use → read the docs:

- **Principles**: <https://kentcdodds.com/blog/write-tests> ("Write tests. Not too many. Mostly integration.")
- **What to test / implementation details**: <https://kentcdodds.com/blog/testing-implementation-details>
- **RTL**: <https://testing-library.com/docs/react-testing-library/intro>
- **Queries (priority)**: <https://testing-library.com/docs/queries/about> (`getByRole` > `getByLabelText` > `getByText` > `getByTestId`)
- **Vitest**: <https://vitest.dev/guide/>
- **Mocking**: <https://vitest.dev/guide/mocking>
- **Playwright**: <https://playwright.dev/docs/intro>

### Concrete rules from the docs

Source: <https://testing-library.com/docs/queries/about>

> Query priority: `getByRole` > `getByLabelText` > `getByPlaceholderText` > `getByText` > `getByDisplayValue` > `getByAltText` > `getByTitle` > `getByTestId` (escape hatch)

Source: <https://kentcdodds.com/blog/write-tests>

> "I pretty much only mock: 1. Network requests 2. Components responsible for animation"

Source: <https://testing-library.com/docs/user-event/intro>

> Use `userEvent` rather than `fireEvent` (simulates a real user).

### OLS technical setup

**Structure:**

- One test file per source file: `my-component.test.tsx` next to `my-component.tsx`
- Naming: `*.test.ts` for utilities, `*.test.tsx` for components/pages
- E2E tests in `e2e/` (separate from Vitest)
- No separate `__tests__/` folder — co-locate tests and source

**Vitest environment** (doc: <https://vitest.dev/config/>):

- `environment: 'happy-dom'` — faster than jsdom (Vitest doc)
- `css: false` — do not load CSS in tests
- `restoreMocks: true` — automatic restoration of spies
- `clearMocks: true` — reset of calls between each test
- `testTimeout: 10_000` — timeout per test
- `exclude: ['e2e/**']` — Playwright has its own runner

**Playwright E2E:**

- Config: `playwright.config.ts` (webServer auto-starts Vite on port 3000)
- `pnpm test:e2e` (headless), `pnpm test:e2e:ui` (interactive mode)

**CI:**

- Unit/integration tests run with **sharding** (4 parallel shards)
- E2E tests run in a separate job with Playwright Chromium
- sonarjs (ESLint plugin, AgDR-0027) flags bugs/smells/duplication inline during lint
- Local command: `pnpm test` (watch), `pnpm test:coverage` (with report), `pnpm test:e2e`

### Forbidden

- `setTimeout` / `setInterval` without `vi.useFakeTimers()` — use `waitFor()` or `findBy*`
- `vi.mock('react-router-dom')` — use `MemoryRouter`

---

## Code quality — pipeline

### Quality scripts

| Command             | Description                                                     |
| ------------------- | --------------------------------------------------------------- |
| `pnpm lint`         | ESLint with `--max-warnings=0` (no warning tolerated)           |
| `pnpm lint:fix`     | ESLint with `--fix --max-warnings=0` (auto-fixes imports, etc.) |
| `pnpm typecheck`    | `tsc --noEmit` (type checking without build)                    |
| `pnpm format`       | Prettier — format the code                                      |
| `pnpm format:check` | Prettier — check the formatting (CI)                            |

### In CI (Forgejo Actions)

1. **Format check** — `pnpm format:check`
2. **Lint** — `pnpm lint` (0 warning tolerated, includes import order)
3. **Type check** — `pnpm typecheck`
4. **Unit/integration tests** — Vitest with sharding (4 shards)
5. **E2E tests** — Playwright Chromium
6. **sonarjs ESLint plugin** — static analysis inline (AgDR-0027); coverage via vitest
7. **Build** — `pnpm build` (`tsc -b && vite build`)

### Configured tools

| Tool                       | Config                             | Role                                                                              |
| -------------------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| **Prettier**               | `.prettierrc`                      | Automatic formatting (semi, singleQuote, trailing commas, Tailwind class sorting) |
| **ESLint**                 | `eslint.config.js`                 | Lint TypeScript/React (hooks, i18n, no-console, max-lines, etc.)                  |
| **eslint-config-prettier** | Integrated into `eslint.config.js` | Disables the ESLint rules that conflict with Prettier                             |
| **TypeScript**             | `tsconfig.json`                    | Strict mode, noUnusedLocals, noUnusedParameters                                   |
| `package.json` `engines`   | `"node": ">=24"`                   | npm warns if the version is lower                                                 |
