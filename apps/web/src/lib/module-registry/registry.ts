import i18n from '@/i18n';
import type { ContextualTip } from '@/lib/tour/types';

import { logger } from '../logger';
import type {
  ModuleActivityPanel,
  ModuleDefinition,
  ModuleSearchProvider,
  ModuleSection,
  ModuleSettingsSection,
  TourStep,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE REGISTRY — Central singleton that all shell components read from
//
// The registry replaces all hardcoded module lists in the codebase:
// - Router reads routes from registry
// - Command palette reads navigation + commands from registry
// - Global search iterates search providers from registry
// - Breadcrumbs, status bar, menu bar resolve labels from registry
// - Split editor pane resolves components from registry
// - Dashboard reads widgets from registry
// ═══════════════════════════════════════════════════════════════════════════

class ModuleRegistry {
  private modules = new Map<string, ModuleDefinition>();
  private routeIndex = new Map<string, ModuleDefinition>();
  private moduleKeyIndex = new Map<string, ModuleDefinition>();

  /** Register a module definition */
  register(definition: ModuleDefinition): void {
    if (this.modules.has(definition.id)) {
      if (import.meta.env.DEV) {
        logger.warn(`Module "${definition.id}" is already registered — skipping`);
      }
      return;
    }

    // DEV-only validation
    if (import.meta.env.DEV) {
      this.validateModule(definition);
    }

    this.modules.set(definition.id, definition);
    this.routeIndex.set(`/${definition.route.path}`, definition);
    this.moduleKeyIndex.set(definition.moduleKey, definition);
  }

  /** Check if a module is likely a collection (data) module based on platform */
  private isCollectionModule(def: ModuleDefinition): boolean {
    return def.platform === 'lab' || def.platform === 'atlas';
  }

  /** DEV-only: validate module definition and warn about missing recommended features */
  private validateModule(def: ModuleDefinition): void {
    const id = def.id;

    // Collection modules (#746) share the single `collection` tour fired by the
    // launcher, so they carry no per-module tour by design — only warn otherwise.
    if (!def.tour?.length && !def.collection) {
      logger.warn(`[registry] Module "${id}" has no tour: add tour steps for guided onboarding`);
    }

    if (this.isCollectionModule(def) && def.search === undefined) {
      logger.warn(
        `[registry] Module "${id}" has no search provider — users can't find ${id} entities via command palette`,
      );
    }

    if (!i18n.exists(def.translationKey)) {
      logger.warn(
        `[registry] Module "${id}" translation key "${def.translationKey}" not found in i18n`,
      );
    }
  }

  /** Get all registered modules */
  getAll(): ModuleDefinition[] {
    return Array.from(this.modules.values());
  }

  /** Get a module by its id */
  getById(id: string): ModuleDefinition | undefined {
    return this.modules.get(id);
  }

  /** Get all modules for a given platform */
  /**
   * PRODUCT modules for a platform's hub/nav (AgDR-0224 / AgDR-LOCAL-0031). Only
   * `kind:'product'` surfaces belong in the platform hub + the classic nav —
   * SYSTEM / cross-cutting / shared-service surfaces live in the utility cluster,
   * never under a Munin/Hugin platform group.
   */
  getByPlatform(platform: ModuleDefinition['platform']): ModuleDefinition[] {
    return this.getAll().filter(
      (m) => m.platform === platform && m.kind === 'product' && !m.hidden,
    );
  }

  /**
   * Resolve a route path to its module definition.
   * Matches the longest prefix: '/atlas/bacteriology/sub' matches '/atlas/bacteriology'.
   */
  getByRoute(path: string): ModuleDefinition | undefined {
    // Exact match first
    const exact = this.routeIndex.get(path);
    if (exact) return exact;

    // Prefix match (longest wins)
    let bestMatch: ModuleDefinition | undefined;
    let bestLength = 0;

    for (const [routePath, def] of this.routeIndex) {
      if (path.startsWith(routePath) && routePath.length > bestLength) {
        bestMatch = def;
        bestLength = routePath.length;
      }
    }

    return bestMatch;
  }

  /**
   * Resolve a route path segment to its module definition.
   * Useful for breadcrumbs: resolves 'bacteriology' to the module.
   */
  getBySegment(segment: string): ModuleDefinition | undefined {
    return this.getAll().find((m) => {
      const lastSegment = m.route.path.split('/').pop();
      return lastSegment === segment;
    });
  }

  /** Get all modules that provide a search function */
  getSearchProviders(): { module: ModuleDefinition; provider: ModuleSearchProvider }[] {
    return this.getAll()
      .filter((m): m is ModuleDefinition & { search: ModuleSearchProvider } => !!m.search && !m.hidden)
      .map((m) => ({ module: m, provider: m.search }));
  }

  /** Get all commands from all modules */
  getCommands(): {
    module: ModuleDefinition;
    commands: NonNullable<ModuleDefinition['commands']>;
  }[] {
    return this.getAll()
      .filter(
        (m): m is ModuleDefinition & { commands: NonNullable<ModuleDefinition['commands']> } =>
          !!m.commands && m.commands.length > 0 && !m.hidden,
      )
      .map((m) => ({ module: m, commands: m.commands }));
  }

  /** Get all widgets from all modules */
  getWidgets(): {
    module: ModuleDefinition;
    widgets: NonNullable<ModuleDefinition['widgets']>;
  }[] {
    return this.getAll()
      .filter(
        (m): m is ModuleDefinition & { widgets: NonNullable<ModuleDefinition['widgets']> } =>
          !!m.widgets && m.widgets.length > 0,
      )
      .map((m) => ({ module: m, widgets: m.widgets }));
  }

  /** Get all modules that provide an activity bar panel */
  getActivityPanels(): { module: ModuleDefinition; panel: ModuleActivityPanel }[] {
    return this.getAll()
      .filter(
        (m): m is ModuleDefinition & { activityPanel: ModuleActivityPanel } => !!m.activityPanel,
      )
      .map((m) => ({ module: m, panel: m.activityPanel }));
  }

  /** Get all modules that provide a guided tour */
  getTours(): { module: ModuleDefinition; steps: TourStep[] }[] {
    return this.getAll()
      .filter((m): m is ModuleDefinition & { tour: TourStep[] } => !!m.tour && m.tour.length > 0)
      .map((m) => ({ module: m, steps: m.tour }));
  }

  /** Get all settings sections from all modules */
  getSettings(): { module: ModuleDefinition; sections: ModuleSettingsSection[] }[] {
    return this.getAll()
      .filter(
        (m): m is ModuleDefinition & { settings: ModuleSettingsSection[] } =>
          !!m.settings && m.settings.length > 0,
      )
      .map((m) => ({ module: m, sections: m.settings }));
  }

  /** Get all navigable sections from all modules (for command palette discovery) */
  getSections(): { module: ModuleDefinition; sections: ModuleSection[] }[] {
    return this.getAll()
      .filter(
        (m): m is ModuleDefinition & { sections: ModuleSection[] } =>
          !!m.sections && m.sections.length > 0,
      )
      .map((m) => ({ module: m, sections: m.sections }));
  }

  /** Get all contextual tips from all modules */
  getTips(): { module: ModuleDefinition; tips: ContextualTip[] }[] {
    return this.getAll()
      .filter(
        (m): m is ModuleDefinition & { tips: ContextualTip[] } => !!m.tips && m.tips.length > 0,
      )
      .map((m) => ({ module: m, tips: m.tips }));
  }

  /** Get all unique categories for a platform (PRODUCTS only — AgDR-0224 / LOCAL-0031:
   * SYSTEM / cross-cutting / shared-service surfaces never appear in product nav). */
  getCategories(platform: 'atlas' | 'lab'): string[] {
    const categories = new Set<string>();
    for (const mod of this.modules.values()) {
      if (mod.platform === platform && mod.kind === 'product' && !mod.hidden && mod.category) {
        categories.add(mod.category);
      }
    }
    return Array.from(categories);
  }

  /** Get PRODUCT modules grouped by category for a platform (AgDR-0224 / LOCAL-0031:
   * non-product kinds are excluded from the hub/nav — they live in the utility area). */
  getByCategory(platform: 'atlas' | 'lab'): Map<string, ModuleDefinition[]> {
    const groups = new Map<string, ModuleDefinition[]>();
    for (const mod of this.modules.values()) {
      if (mod.platform !== platform || mod.kind !== 'product' || mod.hidden) continue;
      const cat = mod.category ?? 'other';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(mod);
    }
    return groups;
  }

  /** Get the full route path for a module by id, e.g. '/lab/notes' */
  getRoutePath(moduleId: string): string | undefined {
    const mod = this.getById(moduleId);
    return mod ? `/${mod.route.path}` : undefined;
  }

  /** Get a module by its backend catalogue key */
  getByModuleKey(moduleKey: string): ModuleDefinition | undefined {
    return this.moduleKeyIndex.get(moduleKey);
  }

  /**
   * The canonical cross-module entity slug (LOCAL-0008 morph map / AgDR-0231) for a
   * module, resolved from the registry by its `id` OR backend `moduleKey`. This is
   * the value the cross-cutting overlays (annotation / signet / favorite /
   * audit-trail) MUST key on — derived here, never a free string re-typed at an
   * overlay call-site. Falls back to the input when unresolved (defensive).
   */
  getEntitySlug(idOrModuleKey: string): string {
    const def = this.getById(idOrModuleKey) ?? this.getByModuleKey(idOrModuleKey);
    return def?.entitySlug ?? def?.moduleKey ?? idOrModuleKey;
  }

  /**
   * Reverse of {@link getEntitySlug}: resolve a canonical cross-module entity
   * slug (LOCAL-0008 morph map / AgDR-0231) back to its module. Used to render a
   * human entity name for an audit-trail action (`<slug>.<verb>`, AgDR-LOCAL-0032
   * §3) — the slug is the same `entitySlug ?? moduleKey` value the overlays key
   * on. Returns undefined for an unknown slug (caller falls back to raw).
   */
  getByEntitySlug(slug: string): ModuleDefinition | undefined {
    return this.getAll().find((m) => (m.entitySlug ?? m.moduleKey) === slug);
  }

  /**
   * The SYSTEM surface hosting the aggregate notification feed (AgDR-LOCAL-0030
   * role accessor — "core never names a module"). Resolves the `kind:'system'`
   * surface that declares a `notificationProvider`, so the shell reaches the
   * notification centre by ROLE, never by the literal `getById('notifications')`.
   * Per-module notification SOURCES (AgDR-LOCAL-0013) also declare a
   * `notificationProvider` but are `kind:'product'`, so they are not matched.
   */
  getNotificationFeed(): ModuleDefinition | undefined {
    return this.getAll().find((m) => m.kind === 'system' && m.notificationProvider !== undefined);
  }

  /** The aggregate notification provider (unread count / stream), resolved by role. */
  getNotificationProvider(): ModuleDefinition['notificationProvider'] | undefined {
    return this.getNotificationFeed()?.notificationProvider;
  }

  /** The route path to the notification feed, resolved by role (not a hardcoded id). */
  getNotificationRoutePath(): string | undefined {
    const feed = this.getNotificationFeed();
    return feed ? this.getRoutePath(feed.id) : undefined;
  }

  /**
   * The cross-cutting / shared-service surfaces whose aggregate "all my X" view
   * gets a visible front-door in the utility area (AgDR-LOCAL-0036) — signets,
   * annotations, archive, file-storage, etc. Resolved BY ROLE (`kind`), never a
   * hardcoded id (LOCAL-0030 guardrail): products live in the hub, and the SYSTEM
   * notification feed has its own cluster bell, so both are excluded. The set is
   * derived, so a new cross-cutting surface joins automatically.
   */
  getUtilitySurfaces(): ModuleDefinition[] {
    return this.getAll().filter((m) => m.kind === 'cross-cutting' || m.kind === 'shared-service');
  }

  /** Check if a module is registered */
  has(id: string): boolean {
    return this.modules.has(id);
  }

  /** Get total number of registered modules */
  get size(): number {
    return this.modules.size;
  }
}

/** Singleton registry instance — import this in all shell components */
export const registry = new ModuleRegistry();

/** Filter modules to only those the user can access (use with module-access-store) */
export function filterAccessibleModules(
  modules: ModuleDefinition[],
  canAccess: (key: string) => boolean,
): ModuleDefinition[] {
  return modules.filter((m) => canAccess(m.moduleKey));
}
