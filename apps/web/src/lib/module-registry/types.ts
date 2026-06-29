import type { ComponentType, LazyExoticComponent } from 'react';

import type { PanelKind } from '@/lib/panel-zone';
import type { ContextualTip, TourStep } from '@/lib/tour/types';
import type { DynamicBottomTab } from '@/stores/bottom-panel-store';

/**
 * The closed view-mode catalogue (AgDR-0207). The six collection views a data
 * module may opt into. `ViewMode` (`'table' | 'cards'`) is the historical 2-view
 * subset kept for back-compat in `components/modules`.
 */
export type ViewType = 'table' | 'cards' | 'calendar' | 'timeline' | 'kanban' | 'gantt' | 'feed';

/**
 * In-view / in-cell editing descriptor (AgDR-0202 in-view editing contract +
 * AgDR-LOCAL-0021 §3). A field declared here becomes editable inside the data views
 * (a table cell, a drag-as-edit gesture), all routed through the single `onPatch`
 * channel. Pure data (no component types) so it stays in `lib/` (boundary rule,
 * AgDR-0023) and is imported by the view layer's `ViewFieldMap`.
 */
export type EditableFieldKind =
  | 'text'
  | 'number'
  | 'select'
  | 'date'
  | 'checkbox'
  | 'textarea'
  | 'tags'
  | 'color';

export interface EditableFieldDescriptor {
  /** Which inline editor renders this field (maps to an `Inline*` primitive). */
  kind: EditableFieldKind;
  /** Options for `kind: 'select'`. */
  options?: { value: string; label: string }[];
  /**
   * Per-record gate. Return `true` to make this field read-only for the given item
   * (e.g. an ELN entry whose `status !== 'DRAFT'`). The view-layer gate is a UX
   * affordance only; the binding enforcement is server-side (AgDR-LOCAL-0011).
   * `item` carries `id` (numeric for collection rows); cast to the module's row
   * type to read domain fields, e.g. `(item) => (item as Entry).status !== 'DRAFT'`.
   */
  readOnly?: (item: { id: number | string }) => boolean;
}

/** Map of field key → editability descriptor (AgDR-LOCAL-0021 §1). */
export type EditableFieldMap = Record<string, EditableFieldDescriptor>;

/**
 * Contract-bound editable-field declaration (AgDR-LOCAL-0021 §3a). Binds the
 * declared keys to `keyof TUpdate` — the module's PATCH (`Update*Dto`) contract —
 * so a field that is not actually PATCH-able (a typo, or a read-only / derived
 * column the endpoint rejects) is a COMPILE error instead of a silent no-op, and
 * `kind` defaults to `'text'` (the scalar case the whole rollout uses). Pass
 * `true` for the default-text shorthand, or a partial descriptor to override
 * `kind` / `options` / `readOnly`.
 *
 * Scope is deliberate (it does NOT auto-derive the field set): it enforces
 * contract *membership*, while *which* fields are exposed stays the conservative
 * per-module whitelist + `readOnly` gate (§3a blocker iv). Auto-deriving the full
 * PATCH surface from the contract is the explicitly-deferred codegen follow-up,
 * not this — the orval output is runtime-erased TS interfaces, so that path needs
 * a manifest codegen step (it cannot be reflected at runtime).
 */
export function defineEditable<TUpdate>(
  fields: Partial<Record<keyof TUpdate & string, true | Partial<EditableFieldDescriptor>>>,
): EditableFieldMap {
  const out: EditableFieldMap = {};
  for (const key of Object.keys(fields)) {
    const spec = fields[key as keyof TUpdate & string];
    if (!spec) continue;
    // `true` is the default-text shorthand; an object is a partial descriptor.
    // Discriminate by `typeof` (not `=== true`) so the descriptor's keys/options
    // /readOnly are spread through while a bare `true` just gets the text default.
    out[key] = typeof spec === 'object' ? { kind: 'text', ...spec } : { kind: 'text' };
  }
  return out;
}

/**
 * Per-module collection capability (AgDR-LOCAL-0021). The applicable subset of the
 * `ViewType` catalogue plus the field mappings the non-trivial views need. Declared
 * on `ModuleDefinition.collection` and consumed via `registry.getCollection`, so the
 * 6-view catalogue is a *declared capability* (like search/widgets) rather than the
 * per-feature ad-hoc wiring it grew up as. The view *renderers* + data (columns, card
 * config, query SPI) stay where the data lives; this is the shell-level declaration.
 */
export interface CollectionCapability {
  /** Applicable subset of the catalogue; the first entry is the default view. */
  views: ViewType[];
  /**
   * Ids of module-specific custom views (AgDR-0207 trip-wire (a) + AgDR-LOCAL-0021)
   * registered via `registerView` in the views registry — e.g. the phylogeny tree
   * or the microplate plate grid. These extend the standard `views` catalogue in
   * the toggle + dispatcher. Kept as `string[]` ids (not renderers) so this lib/
   * type never imports a component-layer type (boundary rule, AgDR-0023). The
   * effective view list is `[...views, ...customViews]`; the default stays
   * `views[0]`.
   */
  customViews?: string[];
  /** Calendar view — which field holds the date. */
  calendar?: { dateField: string };
  /** Timeline view — which fields hold the start/end. */
  timeline?: { startField: string; endField: string };
  /** Gantt view — which fields hold the start/end. */
  gantt?: { startField: string; endField: string };
  /** Kanban view — the status field (a CWA enum per AgDR-0204) + optional full
   * ordered column set so empty status columns still render. */
  kanban?: { statusField: string; statuses?: string[] };
  /**
   * Graph view (AgDR-0232 / AgDR-LOCAL-0037) — the canonical AgDR-0231 entity
   * `entityType` slug the collection's items are keyed by (so the EntityLink
   * edges + per-user CanvasLayout positions resolve to the right endpoints), and
   * which item field renders as a node's label. Declared on the enabled modules
   * in Phase 3; the `graph` custom view reads it via `ViewFieldMap`.
   */
  graph?: { entityType: string; labelField?: string };
  /**
   * In-view editing (AgDR-0202 in-view contract / AgDR-LOCAL-0021 §3). Declares
   * which item fields are editable inside the views (table cell, drag-as-edit),
   * each with its editor `kind` + an optional per-record `readOnly` gate. The actual
   * write goes through the module's `useFieldPatch` → `onPatch` channel; absent →
   * the views stay read-only.
   */
  editable?: { fields: EditableFieldMap };
}

export type { ContextualTip, TourStep } from '@/lib/tour/types';

// ─── Sidebar Panels ─────────────────────────────────────────────────────

/** Panel that a module contributes to the primary or secondary sidebar */
export interface ModuleSidebarPanel {
  /** Panel id (module-scoped, will be prefixed with moduleKey at registration) */
  id: string;
  /** i18n key for the panel label */
  labelKey: string;
  /** Lucide icon name */
  icon: string;
  /**
   * Panel kind (AgDR-LOCAL-0026 item 8) — the default zone is *derived* from it
   * (navigation/filter → Primary, inspector → Secondary). Prefer this over the
   * raw `defaultZone`.
   */
  kind?: PanelKind;
  /**
   * @deprecated AgDR-LOCAL-0026 item 8 — declare `kind` and let the zone derive.
   * Raw zone override, kept for back-compat; ignored when `kind` is set.
   */
  defaultZone?: 'primary' | 'secondary';
  /** Sort priority (lower = first, default 50) */
  priority?: number;
  /** Lazy-loaded component for the panel content, or omit for portal-based panels */
  component?: LazyExoticComponent<ComponentType<unknown>>;
}

// ─── Activity Panel ──────────────────────────────────────────────────────

/** Compact panel that a module contributes to the activity bar sidebar */
export interface ModuleActivityPanel {
  /** Unique panel id (defaults to module id if not provided) */
  id?: string;
  /** i18n key for the panel title */
  titleKey: string;
  /** Lucide icon name for the activity bar button */
  icon: string;
  /** Lazy-loaded React component to render as compact panel content */
  component: LazyExoticComponent<ComponentType<unknown>>;
  /** Sort priority in activity bar (lower = higher, default 50) */
  priority?: number;
  /** Optional React hook returning the current badge count (reactive, no polling) */
  useBadgeCount?: () => number;
}

// ═══════════════════════════════════════════════════════════════════════════
// MODULE REGISTRY TYPES — The contract every module must implement
//
// This is the "extension API" of OLS. Like VS Code, the core provides
// the environment (sidebar, panels, tabs, command palette, etc.) and
// modules plug their content via this standardized contract.
//
// Rule: adding a module = creating files in src/features/{module}/ only.
// The core never references modules by name — it reads from the registry.
// ═══════════════════════════════════════════════════════════════════════════

/** Route definition for a module */
export interface ModuleRoute {
  /** Route path relative to root, e.g. 'atlas/bacteriology' */
  path: string;
  /** Lazy-loaded page component */
  element: LazyExoticComponent<ComponentType<unknown>>;
  /** Optional child routes */
  children?: ModuleRoute[];
  /** If true, route is accessible without authentication */
  public?: boolean;
}

/** Search result returned by a module's search provider */
export interface ModuleSearchResult {
  id: string | number;
  title: string;
  subtitle?: string;
  tags?: string[];
}

/** Search provider that a module can register for federated search */
export interface ModuleSearchProvider {
  /** Translation key for search result group header */
  resultTypeKey: string;
  /** Lucide icon name for search results */
  resultIcon: string;
  /** Route path to navigate when a result is selected */
  resultRoute: string;
  /** Full-text entity search (@ mode) — searches across entity fields */
  search: (query: string) => Promise<ModuleSearchResult[]>;
  /** Tag-specific search (# mode) — cheap prefix match on tags. Presence = module supports tag search. */
  searchByTag?: (tag: string) => Promise<ModuleSearchResult[]>;
}

/** Section that a module exposes for command palette navigation + scroll-to-anchor */
export interface ModuleSection {
  /** Section id — must match the DOM id attribute in SectionsLayout */
  id: string;
  /** i18n key for the section label */
  labelKey: string;
  /** Lucide icon name in kebab-case */
  icon: string;
  /** Extra searchable keywords (not translated, used for fuzzy matching) */
  keywords?: string[];
}

/** Command that a module contributes to the command palette */
export interface ModuleCommand {
  id: string;
  /** i18n key for the command label */
  labelKey: string;
  /** Lucide icon name */
  icon?: string;
  /** Action to execute */
  action: () => void;
  /** Keyboard shortcut (display only) */
  shortcut?: string;
}

/**
 * Semantic category of a module action (AgDR-LOCAL-0025). The target model
 * derives an action's surface from its category/priority/context instead of a
 * hand-picked `placement`. Optional during the incremental migration.
 */
export type ActionCategory =
  | 'create'
  | 'output'
  | 'representation'
  | 'find'
  | 'selection'
  | 'domain'
  | 'config';

/**
 * Importance tier (AgDR-LOCAL-0025), from frequency × importance. Drives whether
 * an action is an always-visible primary (capped at 3 in the Module Action Band)
 * or folds into the overflow `⋯`.
 */
export type ActionPriority = 'primary' | 'secondary' | 'rare';

/**
 * When an action is available (AgDR-LOCAL-0025), which selects its surface:
 * `always` → Module Action Band; `selection` → contextual selection bar;
 * `item` → row context menu.
 */
export type ActionContext = 'always' | 'selection' | 'item';

/**
 * What an action does (AgDR-LOCAL-0025): run a callback, or open a shell panel
 * (`opens-panel(panelId)` in the AgDR). Absent ⇒ a plain action.
 */
export type ActionTarget = { kind: 'action' } | { kind: 'opens-panel'; panelId: string };

/** Action that a module contributes to toolbar/menu bar */
export interface ModuleAction {
  id: string;
  /** Semantic category (AgDR-LOCAL-0025) — drives derived placement (e.g. a
   * `create` action surfaces as a FAB on mobile). Optional during migration. */
  category?: ActionCategory;
  /** Importance tier (AgDR-LOCAL-0025) — primary (always-visible, ≤3) vs
   * secondary/rare (overflow). Defaults to `secondary` when omitted. */
  priority?: ActionPriority;
  /** Availability context (AgDR-LOCAL-0025) — selects the surface (band /
   * selection bar / item menu). Defaults to `always` when omitted. */
  context?: ActionContext;
  /** What the action does (AgDR-LOCAL-0025) — run, or open a panel. */
  target?: ActionTarget;
  /** i18n key for the action label */
  labelKey: string;
  /** Lucide icon name */
  icon: string;
  /** Whether this action is available on mobile */
  mobile: boolean;
  /** Action callback */
  action: () => void;
  /** Returns true when the action is in an "active" state (e.g., compare mode on) */
  isActive?: () => boolean;
  /** Returns true when the action should be disabled */
  isDisabled?: () => boolean;
  /** Button variant when rendered in the contextual selection bar (AgDR-LOCAL-0025). */
  variant?: 'default' | 'destructive';
  /**
   * Confirmation gate for a destructive action (boring-standard: destructive bulk
   * actions confirm — PatternFly Bulk selection, NN/g Bulk actions). When present,
   * the contextual bar wraps the action in a confirm dialog before running it.
   * `descriptionKey` is interpolated with `{ count }`.
   */
  confirm?: { titleKey: string; descriptionKey: string; confirmKey: string };
  /** Show a visual separator before this action */
  separator?: boolean;
}

// ─── Widget Settings ─────────────────────────────────────────────────────

/** A single configurable setting for a widget */
export type WidgetSettingDef =
  | { key: string; type: 'boolean'; labelKey: string; defaultValue: boolean }
  | {
      key: string;
      type: 'select';
      labelKey: string;
      defaultValue: string;
      options: { value: string; labelKey: string }[];
    };

/** Grid size expressed in columns and rows */
export interface WidgetGridSize {
  /** Number of columns to span (on a 4-column grid) */
  w: number;
  /** Number of rows to span */
  h: number;
}

/** Widget that a module contributes to the dashboard */
export interface ModuleWidget {
  /** Unique widget id, e.g. 'bacteriology-recent-ids' */
  id: string;
  /** i18n key for widget title */
  titleKey: string;
  /** Lucide icon name */
  icon: string;
  /** React component to render as widget content */
  component: ComponentType;
  /** Default grid dimensions (on a 4-column grid) */
  defaultSize: WidgetGridSize;
  /** Minimum resize constraints */
  minSize?: WidgetGridSize;
  /** Maximum resize constraints */
  maxSize?: WidgetGridSize;
  /** Whether visible by default on the dashboard */
  defaultVisible: boolean;
  /** Optional configurable settings for this widget */
  settings?: WidgetSettingDef[];
}

/** Lifecycle hooks for module activation/deactivation */
export interface ModuleLifecycle {
  /** Called when the module route is entered. Return a cleanup function (optional). */
  onActivate?: () => void | (() => void);
  /** Called when the module route is exited */
  onDeactivate?: () => void;
}

/** A single configurable setting field contributed by a module */
export type ModuleSettingField =
  | { key: string; type: 'toggle'; labelKey: string; defaultValue: boolean }
  | {
      key: string;
      type: 'select';
      labelKey: string;
      defaultValue: string;
      options: { value: string; labelKey: string }[];
    }
  | {
      key: string;
      type: 'number';
      labelKey: string;
      defaultValue: number;
      min?: number;
      max?: number;
    }
  | { key: string; type: 'text'; labelKey: string; defaultValue: string };

/** Settings section that a module contributes to the global Settings page */
export interface ModuleSettingsSection {
  /** i18n key for the section title */
  titleKey: string;
  /** Setting fields in this section */
  fields: ModuleSettingField[];
}

/**
 * The contract every module must implement.
 *
 * Modules register a ModuleDefinition and the core shell uses it to:
 * - Generate routes (router)
 * - Populate the command palette (navigation + commands)
 * - Run federated search (@)
 * - Show breadcrumbs, status bar labels, menu bar labels
 * - Render in split view
 * - Display dashboard widgets
 * - Register bottom panel tabs
 * - Show compact activity bar panels with optional badges
 */
export interface ModuleDefinition {
  /** Unique module identifier */
  id: string;
  /** Backend catalogue key for API correlation, e.g. 'MUNIN_BACTERIO' */
  moduleKey: string;
  /**
   * Canonical cross-module entity slug — the LOCAL-0008 morph-map key consumed by
   * every cross-cutting overlay (annotation / signet / favorite / audit-trail) and
   * the audit projection (AgDR-0231). Defaults to `moduleKey`; set explicitly ONLY
   * when the target-entity slug differs from the module key (e.g. bacteriology →
   * 'bacterium', mycology → 'fungus', inventory → 'inventory-item', sop →
   * 'sop-procedure'). Overlay factories derive the overlay entityType from this —
   * never from a free string passed at the call-site.
   */
  entitySlug?: string;
  /** i18n key for the module title, e.g. 'bacteriology.title' */
  translationKey: string;
  /** i18n key for the module description (used in hub cards) */
  descriptionKey?: string;
  /** Lucide icon name in kebab-case (e.g. 'flask-conical', 'microscope') */
  icon: string;
  /** Custom SVG icon name for the hub card. Resolves to public/module-icons/{svgIcon}.svg */
  svgIcon?: string;
  /** Module accent color as HSL string */
  accentColor: string;
  /** Platform this module belongs to */
  platform: 'atlas' | 'lab' | 'system';
  /**
   * Module KIND (AgDR-0224 / AgDR-LOCAL-0030) — what this surface IS, by the
   * CQRS deletion test ("delete every other module — what's left?"). Orthogonal
   * to `platform` (which hub) and to the layout (content shape):
   * - `product`        owns a domain write-model — gated, primary nav, brand icon
   * - `system`         aggregates/reflects others, owns no domain — utility area, never gated, FEED
   * - `cross-cutting`  overlays other modules' entities (LOCAL-0008) — not gated
   * - `shared-service` a capability consumed via an SPI port — not a hub product
   */
  kind: 'product' | 'system' | 'cross-cutting' | 'shared-service';
  /** Capability flag (AgDR-LOCAL-0030) — this surface participates in the notification feed (its `notificationProvider` posts). */
  providesNotifications?: boolean;
  /** Capability flag (AgDR-LOCAL-0030) — this surface provides a file-storage bucket via the FileStorage SPI (LOCAL-0018). */
  providesFileBucket?: boolean;
  /** Category for grouping in hub pages, sidebar, and menus */
  category?: 'sciences' | 'labo' | 'outils' | 'organisation' | 'qualite' | 'communication';
  /** Route configuration */
  route: ModuleRoute;
  /** Optional: admin view component — rendered instead of user view when user is ADMIN */
  adminView?: LazyExoticComponent<ComponentType<unknown>>;
  /** Optional: federated search provider for @ and # modes. Set null to explicitly opt out of search. */
  search?: ModuleSearchProvider | null;
  /** Optional: commands for command palette > mode */
  commands?: ModuleCommand[];
  /** Optional: navigable sections (SectionsLayout pages) — discovered by the command palette */
  sections?: ModuleSection[];
  /** Optional: bottom panel tabs (registered on module mount) */
  bottomPanelTabs?: DynamicBottomTab[];
  /** Optional: dashboard widgets */
  widgets?: ModuleWidget[];
  /** Optional: compact panel for the activity bar sidebar */
  activityPanel?: ModuleActivityPanel;
  /** Optional: panels contributed to the primary/secondary sidebars */
  sidebarPanels?: ModuleSidebarPanel[];
  /** Optional: guided tour steps for this module (auto-triggered on first visit) */
  tour?: TourStep[];
  /** Optional: lifecycle hooks (called on route enter/exit) */
  lifecycle?: ModuleLifecycle;
  /** Optional: settings sections contributed to the global Settings page */
  settings?: ModuleSettingsSection[];
  /** Optional: contextual tips (single-step hints, auto-triggered based on conditions) */
  tips?: ContextualTip[];
  /** Guest access level: 'none' (default, locked) or 'read' (can view, not write) */
  guestAccess?: 'none' | 'read';

  /**
   * Soft-hide flag (refonte temporaire). When `true`, the module stays registered
   * (so registry↔catalogue parity holds and its code/routes remain intact) but is
   * EXCLUDED from the hub grid and from federated search/command surfaces. Used to
   * retire a module from view while it is being rebuilt — flip back to `false` /
   * remove to bring it back. The route stays mounted (direct URL still works).
   */
  hidden?: boolean;

  /**
   * Optional: collection capability (AgDR-LOCAL-0021). Declares which of the
   * 6-view catalogue (AgDR-0207) this data module opts into + the field mappings
   * the non-trivial views need. Consumed via `registry.getCollection`; the view
   * choice is persisted per-(user, collection) by `useCollectionViewStore`.
   */
  collection?: CollectionCapability;

  /** Optional: notification provider (SPI — registered by the notifications module) */
  notificationProvider?: {
    useUnreadCount: () => { data?: { count: number }; isLoading: boolean };
    useStream: () => void;
    /**
     * Recent-items content for the cluster flyout (AgDR-LOCAL-0031). Rendered
     * inside the generic `SystemFeedFlyout` opened from the cluster bell, above
     * the "See all" link. The feature owns the rendering; the shell only hosts it.
     */
    Flyout?: ComponentType;
  };
  /** Optional: global overlay component mounted once in AppShell (e.g. call window) */
  globalOverlay?: LazyExoticComponent<ComponentType<unknown>>;
}

// ─── Category types & ordering ──────────────────────────────────────────

export type ModuleCategory = NonNullable<ModuleDefinition['category']>;

/** Display order for module categories across sidebar, menu, and hub pages */
export const CATEGORY_ORDER: ModuleCategory[] = [
  'sciences',
  'labo',
  'outils',
  'organisation',
  'qualite',
  'communication',
];

const CATEGORY_LABEL_KEYS: Record<ModuleCategory, string> = {
  sciences: 'hub.categories.sciences',
  labo: 'hub.categories.labo',
  outils: 'hub.categories.outils',
  organisation: 'hub.categories.organisation',
  qualite: 'hub.categories.qualite',
  communication: 'hub.categories.communication',
};

const CATEGORY_SVG_ICONS: Record<ModuleCategory, string> = {
  sciences: 'cat-sciences',
  labo: 'cat-labo',
  outils: 'cat-outils',
  organisation: 'cat-organisation',
  qualite: 'cat-qualite',
  communication: 'cat-communication',
};

const CATEGORY_SVG_ICONS_LAB: Partial<Record<ModuleCategory, string>> = {
  sciences: 'cat-sciences-lab',
};

/** Type guard: is an arbitrary string one of the known module categories? */
export function isModuleCategory(value: string): value is ModuleCategory {
  return CATEGORY_ORDER.some((category) => category === value);
}

export function getModuleCategoryLabelKey(category: string): string {
  return isModuleCategory(category) ? CATEGORY_LABEL_KEYS[category] : category;
}

export function getModuleCategorySvgIcon(
  category: string,
  platform?: 'atlas' | 'lab',
): string | undefined {
  if (!isModuleCategory(category)) return undefined;
  if (platform === 'lab' && category in CATEGORY_SVG_ICONS_LAB) {
    return CATEGORY_SVG_ICONS_LAB[category];
  }
  return CATEGORY_SVG_ICONS[category];
}

/** Sort category entries by the canonical CATEGORY_ORDER */
export function sortByCategory<T>(entries: [string, T][]): [string, T][] {
  const orderIndex = (key: string): number => {
    const idx = isModuleCategory(key) ? CATEGORY_ORDER.indexOf(key) : -1;
    return idx === -1 ? 999 : idx;
  };
  return entries.sort(([a], [b]) => orderIndex(a) - orderIndex(b));
}
