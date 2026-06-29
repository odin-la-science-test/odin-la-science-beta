import { lazy, type ReactNode, Suspense, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { logger } from '@/lib/logger';
import { registry } from '@/lib/module-registry';
import { deriveZoneFromKind } from '@/lib/panel-zone';
import { useAuthStore } from '@/stores';
import { useActivityBarStore } from '@/stores/activity-bar-store';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { PanelFallback, PortalPanelContent } from './panel-renderer-components';

// ═══════════════════════════════════════════════════════════════════════════
// APP PANEL BRIDGE — Registers app-level panels and module-contributed
// activity panels into the unified panel-registry-store, and provides a
// renderPanel() function used by UnifiedSidebar on both sides.
//
// App panels: explorer (always registered)
// Module activity panels: registered dynamically from module definitions
// Module panels: tools (filters), detail (registered dynamically by modules)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Lazy imports for core panel content ─────────────────────────────────

const ExplorerPanel = lazy(() =>
  import('@/components/common/global-sidebar').then((m) => ({ default: m.ExplorerPanel })),
);
const FiltersPanel = lazy(() =>
  import('@/components/common/global-sidebar').then((m) => ({ default: m.FiltersPanel })),
);
const HistoryPanel = lazy(() =>
  import('@/components/common/history-panel').then((m) => ({ default: m.HistoryPanel })),
);

// ─── Panel title resolution ────────────────────────────────────────────

/** Resolves the translation key of a panel from the registry (no hardcoded module names). */
export function getPanelTitleKey(panelId: string): string {
  const panel = usePanelRegistryStore.getState().panels[panelId];
  if (panel?.label) return panel.label;
  // Object-safe fallback (mirrors getItemLabelKey in activity-bar/utils): a bare
  // panelId is often an i18n NAMESPACE (support, notes, …), and `t(namespace)`
  // returns the whole object → "Objects are not valid as a React child" crash
  // (it is rendered as a JSX child in global-sidebar-content). This bites when a
  // persisted sidebar zone references a panel that isn't registered for the
  // current user — e.g. a GUEST whose layout still points at the support panel
  // (guestAccess-gated, so never registered). Resolve to the leaf `<id>.title`
  // (the module-title convention) so `t()` always yields a string, never an
  // object; the real label still comes from `panel.label` once registered.
  return `${panelId}.title`;
}

// ─── App panel registration hook ────────────────────────────────────────

/**
 * Registers built-in app-level panels and module-contributed activity panels on mount.
 * Call this once in AppShell.
 */
export function useRegisterAppPanels() {
  const { t } = useTranslation();
  const registerPanel = usePanelRegistryStore((s) => s.registerPanel);
  const mergeModuleItems = useActivityBarStore((s) => s.mergeModuleItems);

  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');

  useEffect(() => {
    // Register core app-level panels
    registerPanel({
      id: 'explorer',
      label: t('activityBar.explorer'),
      icon: 'file',
      category: 'app',
      zone: 'activity-panel',
      priority: 10,
      renderComponent: ExplorerPanel,
    });
    registerPanel({
      id: 'history',
      label: t('activityBar.history'),
      icon: 'history',
      category: 'app',
      zone: 'activity-panel',
      priority: 15,
      renderComponent: HistoryPanel,
    });

    // Register module-contributed activity panels from the registry
    // Guests only see panels from modules with guestAccess: 'read'
    const activityPanels = registry
      .getActivityPanels()
      .filter(({ module }) => !isGuest || module.guestAccess === 'read');
    const moduleBarItems = activityPanels.map(({ module, panel }) => {
      const panelId = panel.id ?? module.id;
      registerPanel({
        id: panelId,
        label: t(panel.titleKey),
        icon: panel.icon,
        accentColor: module.accentColor,
        category: 'app',
        zone: 'activity-panel',
        priority: panel.priority ?? 50,
        renderComponent: panel.component,
      });
      return {
        id: panelId,
        icon: panel.icon,
        svgIcon: module.svgIcon,
        path: '',
        visible: true,
        type: 'panel' as const,
      };
    });

    // Merge module items into the activity bar store (before settings)
    if (moduleBarItems.length > 0) {
      mergeModuleItems(moduleBarItems);
    }

    // Module-level filters panel — a `filter` kind, so it derives to the Primary
    // (leading) Side Bar (AgDR-LOCAL-0026 item 8), not a hardcoded zone.
    registerPanel({
      id: 'tools',
      label: t('activityBar.modulePanel'),
      icon: 'sliders-horizontal',
      category: 'module',
      zone: deriveZoneFromKind('filter'),
      priority: 10,
      renderComponent: FiltersPanel,
    });

    // Register module-contributed sidebar panels from definitions
    const allModules = registry.getAll();
    for (const mod of allModules) {
      if (!mod.sidebarPanels?.length) continue;
      if (isGuest && mod.guestAccess !== 'read') continue;
      for (const panel of mod.sidebarPanels) {
        const fullId = `${mod.id}-${panel.id}`;
        // AgDR-LOCAL-0026 item 8: derive the default zone from the panel kind;
        // fall back to the deprecated raw `defaultZone`, then `secondary`.
        const defaultZone = panel.kind
          ? deriveZoneFromKind(panel.kind)
          : // eslint-disable-next-line sonarjs/deprecation -- intentional back-compat read of the deprecated raw zone
            (panel.defaultZone ?? 'secondary');
        const resolvedZone = usePanelRegistryStore.getState().getZoneForPanel(fullId, defaultZone);
        registerPanel({
          id: fullId,
          label: t(panel.labelKey),
          icon: panel.icon,
          accentColor: mod.accentColor,
          category: 'module',
          zone: resolvedZone,
          defaultZone,
          priority: panel.priority ?? 50,
          moduleKey: mod.id,
          renderComponent: panel.component ?? undefined,
          isPortal: !panel.component,
        });
      }
    }
  }, [registerPanel, mergeModuleItems, t, isGuest]);
}

// ─── Unified panel renderer ─────────────────────────────────────────────

/**
 * Renders panel content by ID. Used by UnifiedSidebar.
 * All panels are resolved from the panel registry (renderComponent or isPortal).
 */
export function usePanelRenderer() {
  const panels = usePanelRegistryStore((s) => s.panels);

  const renderPanel = useCallback(
    (panelId: string): ReactNode => {
      const panel = panels[panelId];
      if (panel?.renderComponent) {
        const Component = panel.renderComponent;
        return (
          <Suspense fallback={<PanelFallback />}>
            <Component />
          </Suspense>
        );
      }

      // Portal-based panels: render a SidebarPortalZone that creates the portal target
      if (panel?.isPortal) {
        return <PortalPanelContent panelId={panelId} panel={panel} />;
      }

      // Panel not yet registered (zones are persisted, panels are runtime-only — registration
      // happens in useEffect, so the first render can briefly have an empty panels map).
      // Show a loading skeleton instead of an error to avoid a visible "Unknown panel" flash.
      if (import.meta.env.DEV) {
        logger.warn(`[panel-registry] Panel not registered: "${panelId}"`);
      }
      return <PanelFallback />;
    },
    [panels],
  );

  return renderPanel;
}
