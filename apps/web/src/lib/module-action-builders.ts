import type { ModuleAction } from '@/lib/module-registry/types';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE ACTION BUILDERS
//
// Factory functions that create ModuleAction objects for common patterns.
// Used by pre-built layout components (CollectionLayout, SectionsLayout)
// and available for custom modules that need standard actions.
//
// Modules can also create ModuleAction objects directly without these
// builders — the builders are just convenience helpers.
// ═══════════════════════════════════════════════════════════════════════════

/** Creates a "Toggle view mode (table ↔ cards)" menu action */
export function createViewModeAction(opts: {
  viewMode: 'table' | 'cards';
  onToggle: () => void;
}): ModuleAction {
  return {
    id: 'view-mode',
    labelKey: opts.viewMode === 'table' ? 'common.viewCards' : 'common.viewTable',
    icon: opts.viewMode === 'table' ? 'layout-grid' : 'layout-list',
    category: 'representation', // AgDR-LOCAL-0025 → derived to the band representation slot
    context: 'always',
    mobile: true,
    action: opts.onToggle,
    isActive: () => opts.viewMode === 'cards',
  };
}

/** Creates an "Export" menu action */
export function createExportAction(opts: {
  onExport: () => void;
  canExport: boolean;
}): ModuleAction {
  return {
    id: 'export',
    labelKey: 'common.export',
    icon: 'download',
    category: 'output', // AgDR-LOCAL-0025 — secondary → overflow ⋯
    priority: 'secondary',
    context: 'always',
    mobile: true,
    action: opts.onExport,
    isDisabled: () => !opts.canExport,
    separator: true,
  };
}

/** Creates a "New item" toolbar action (e.g. "New Note", "New Contact") */
export function createNewItemAction(opts: { labelKey: string; onNew: () => void }): ModuleAction {
  return {
    id: 'new-item',
    labelKey: opts.labelKey,
    icon: 'plus',
    // AgDR-LOCAL-0025: the primary creation action — band-primary on desktop,
    // surfaced as a FAB on mobile.
    category: 'create',
    priority: 'primary',
    context: 'always',
    mobile: true,
    action: opts.onNew,
  };
}
