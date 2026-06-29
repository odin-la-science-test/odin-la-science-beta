import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useEditorGroupId } from '@/components/common/editor-group-context';
import { useModuleLayout } from '@/components/modules/layout/module-layout-context';
import { usePlatform } from '@/contexts/platform-context';
import { PLATFORMS } from '@/lib/accent-colors';
import { registry } from '@/lib/module-registry';
import type { ModuleAction, ModuleSidebarPanel } from '@/lib/module-registry/types';
import { deriveZoneFromKind } from '@/lib/panel-zone';
import {
  applyWorkspaceSnapshot,
  captureWorkspaceSnapshot,
  getSnapshotKey,
} from '@/lib/workspace-snapshot';
import { useTabsStore, useWorkspaceStore } from '@/stores';
import { useEditorGroupsStore } from '@/stores/editor-groups-store';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';
import type { SidebarSectionMeta } from '@/stores/panel-registry/types';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { useIsDesktop } from './use-is-desktop';
import { useModulePersistence } from './use-module-persistence';

// ═══════════════════════════════════════════════════════════════════════════
// USE MODULE SHELL — Centralizes all shell integration for collection modules
//
// Extracts duplicated logic from collection modules:
//   - Desktop/mobile detection
//   - Detail/filters/panel store registration
//   - Module persistence (save/restore state)
//   - Workspace snapshot capture/restore
//   - External close detection
//   - Visit tracking (addRecent, addTab)
//
// Used by CollectionLayout (and potentially SectionsLayout).
// ═══════════════════════════════════════════════════════════════════════════

export interface UseModuleShellOptions {
  moduleKey: string;
  title: string;
  iconName: string;
  hasDetail?: boolean;
  sidebarSections?: SidebarSectionMeta[];
}

export interface ModuleShellReturn<S extends Record<string, unknown> = Record<string, unknown>> {
  // Layout
  isDesktop: boolean;
  editorGroupId: string;

  // Detail panel
  detailOpen: boolean;
  setDetailOpen: (open: boolean) => void;
  detailPortalTarget: HTMLDivElement | null;

  // Filters
  filterPortalTarget: HTMLDivElement | null;

  // Mobile overlay (shell-managed)
  mobileOverlayTarget: HTMLDivElement | null;

  // Persistence
  moduleKey: string;
  persistRef: React.RefObject<Partial<S>>;
  savedState: S | undefined;
  restoreItem: <I extends { id: number }>(
    items: I[] | undefined,
    setItem: (item: I) => void,
    onNotFound?: () => void,
  ) => void;

  // Toolbar
  registerToolbar: (reg: { moduleKey: string; actions: ModuleAction[] }) => void;
  unregisterToolbar: (moduleKey: string) => void;

  // Helpers
  closeSidebarIfMobile: () => void;
  accentColor: string;
}

/**
 * Default sidebar zone for a module panel: derived from `kind`, falling back to
 * the deprecated raw `defaultZone`, then `secondary` (AgDR-LOCAL-0026 item 8).
 * Mirrors the registration logic in app-panel-bridge so add/remove resolve the
 * same zone the panel was registered under.
 */
function panelDefaultZone(panel: ModuleSidebarPanel): 'primary' | 'secondary' {
  if (panel.kind) return deriveZoneFromKind(panel.kind);
  // eslint-disable-next-line sonarjs/deprecation -- intentional back-compat read of the deprecated raw zone
  return panel.defaultZone ?? 'secondary';
}

/**
 * Mount-effect teardown for {@link useModuleShell}: persist the workspace snapshot
 * and filter-panel state, then unregister this module's panels/toolbar. Store
 * actions are read via getState() (stable zustand refs) so this stays a plain
 * top-level function. Moved verbatim out of the effect — no behaviour change.
 */
function cleanupModuleShell(params: {
  moduleKey: string;
  editorGroupId: string;
  hasSidebar: boolean;
  hasDetail: boolean;
  detailPanelId: string;
}) {
  const { moduleKey, editorGroupId, hasSidebar, hasDetail, detailPanelId } = params;
  const panelStore = usePanelRegistryStore.getState();

  // Save workspace snapshot
  const isSplitOnUnmount = useEditorGroupsStore.getState().splitActive;
  const unmountKey = getSnapshotKey(moduleKey, isSplitOnUnmount);
  const snapshot = captureWorkspaceSnapshot(isSplitOnUnmount);
  useWorkspaceStore.getState().saveModuleSnapshot(unmountKey, snapshot);

  // Save filter panel state
  if (hasSidebar) {
    const toolsZone = panelStore.getZoneForPanel('tools', 'primary');
    const pZone = panelStore.zones[toolsZone];
    const current = pZone.isOpen ? pZone.activeTab : null;
    panelStore.setFilterPanelOpen(moduleKey, current === 'tools');
    panelStore.unregisterFilters(moduleKey, editorGroupId);
  }

  if (hasDetail) {
    const dZone = panelStore.getZoneForPanel(detailPanelId, 'secondary');
    panelStore.removeFromZone(dZone, detailPanelId);
    panelStore.unregisterPanel(detailPanelId);
  }

  useModuleToolbarStore.getState().unregister(moduleKey);

  // Close tools panel (only if we registered it)
  if (hasSidebar) {
    const toolsZone = panelStore.getZoneForPanel('tools', 'primary');
    const pZone = panelStore.zones[toolsZone];
    const current = pZone.isOpen ? pZone.activeTab : null;
    if (current === 'tools') panelStore.closeZone(toolsZone);
  }

  // Remove declared sidebarPanels from zones
  const modDef = registry.getById(moduleKey);
  for (const panel of modDef?.sidebarPanels ?? []) {
    const fullId = `${moduleKey}-${panel.id}`;
    const zone = panelStore.getZoneForPanel(fullId, panelDefaultZone(panel));
    panelStore.removeFromZone(zone, fullId);
  }
}

/**
 * Mount-effect setup for {@link useModuleShell}: register the filters panel, the
 * detail panel (re-opened if it was open on the last visit), the tools panel, and
 * any sidebarPanels declared on the module definition. Verbatim extraction from the
 * registration effect — store actions via stable getState().
 */
function registerModulePanels(params: {
  moduleKey: string;
  title: string;
  resolvedAccent: string;
  editorGroupId: string;
  hasSidebar: boolean;
  hasDetail: boolean;
  sidebarSections: SidebarSectionMeta[];
  detailPanelId: string;
  savedState: Record<string, unknown> | undefined;
  t: (key: string) => string;
}) {
  const {
    moduleKey,
    title,
    resolvedAccent,
    editorGroupId,
    hasSidebar,
    hasDetail,
    sidebarSections,
    detailPanelId,
    savedState,
    t,
  } = params;
  const panelStore = usePanelRegistryStore.getState();

  if (hasSidebar) {
    panelStore.registerFilters(
      { moduleKey, moduleTitle: title, accentColor: resolvedAccent, sidebarSections },
      editorGroupId,
    );
  }
  if (hasDetail) {
    const detailZone = panelStore.getZoneForPanel(detailPanelId, 'secondary');
    panelStore.registerPanel({
      id: detailPanelId,
      label: title,
      icon: 'panel-right',
      accentColor: resolvedAccent,
      category: 'module',
      zone: detailZone,
      defaultZone: 'secondary',
      priority: 10,
      isPortal: true,
      moduleKey,
      editorGroupId,
    });
    // If detail was open when we left, re-open it
    if (savedState?.selectedItemId || savedState?.formMode) {
      panelStore.addToZone(detailZone, detailPanelId);
    }
  }

  // Register tools panel in primary sidebar (only if sidebar has sections)
  if (hasSidebar) {
    const dynamicLabel =
      sidebarSections.length === 1 ? t(sidebarSections[0]!.labelKey) : t('activityBar.modulePanel');
    panelStore.registerPanel({
      id: 'tools',
      label: dynamicLabel,
      icon: 'sliders-horizontal',
      accentColor: resolvedAccent,
      category: 'module',
      zone: 'primary',
      priority: 10,
      // Portal panel: the module's filter/tool sections render into this zone's
      // target via setPortalTarget('tools', …). Without isPortal (and with no
      // renderComponent) usePanelRenderer falls through to a permanent loader (#51).
      isPortal: true,
      moduleKey,
      editorGroupId,
      metadata: { moduleTitle: title, sidebarSections },
    });
  }

  // Open declared sidebarPanels from ModuleDefinition
  const moduleDef = registry.getById(moduleKey);
  for (const panel of moduleDef?.sidebarPanels ?? []) {
    const fullId = `${moduleKey}-${panel.id}`;
    const zone = panelStore.getZoneForPanel(fullId, panelDefaultZone(panel));
    panelStore.addToZone(zone, fullId);
  }
}

/**
 * On mount, restore the saved workspace snapshot for this module; with no snapshot,
 * restore just the filter-panel open/closed state. Verbatim extraction from the
 * registration effect (else-if/else flattened to guard returns) — store actions via
 * stable getState().
 */
function restoreWorkspaceOrFilters(moduleKey: string, hasSidebar: boolean) {
  const isSplit = useEditorGroupsStore.getState().splitActive;
  const snapshotKey = getSnapshotKey(moduleKey, isSplit);
  const savedSnapshot = useWorkspaceStore.getState().getModuleSnapshot(snapshotKey);

  if (savedSnapshot) {
    applyWorkspaceSnapshot(savedSnapshot);
    return;
  }
  if (!hasSidebar) return;

  const panelStore = usePanelRegistryStore.getState();
  const toolsZone = panelStore.getZoneForPanel('tools', 'primary');
  if (panelStore.getFilterPanelOpen(moduleKey)) {
    panelStore.setZoneStack(toolsZone, ['tools']);
    return;
  }
  const pZone = panelStore.zones[toolsZone];
  const current = pZone.isOpen ? pZone.activeTab : null;
  if (current === 'tools') panelStore.closeZone(toolsZone);
}

export function useModuleShell<S extends Record<string, unknown> = Record<string, unknown>>({
  moduleKey,
  title,
  iconName,
  hasDetail = true,
  sidebarSections = [],
}: UseModuleShellOptions): ModuleShellReturn<S> {
  const hasSidebar = sidebarSections.length > 0;
  const { t } = useTranslation();
  const { setSidebarOpen, accentColor } = useModuleLayout();

  // ── Desktop/mobile ──
  const isDesktop = useIsDesktop();

  // ── Editor group ──
  const editorGroupId = useEditorGroupId();

  // ── Platform accent ──
  const platformId = usePlatform();
  const resolvedAccent = platformId ? PLATFORMS[platformId].accent : accentColor;

  // ── Store selectors ──
  const registerToolbar = useModuleToolbarStore((s) => s.register);
  const unregisterToolbar = useModuleToolbarStore((s) => s.unregister);
  const addToZone = usePanelRegistryStore((s) => s.addToZone);
  const removeFromZone = usePanelRegistryStore((s) => s.removeFromZone);

  // ── Portal targets ──
  const detailPanelId = `${moduleKey}-detail`;
  const filterPortalTarget = usePanelRegistryStore((s) =>
    s.getPortalTarget('tools', editorGroupId),
  );
  const detailPortalTarget = usePanelRegistryStore((s) =>
    s.getPortalTarget(detailPanelId, editorGroupId),
  );
  const mobileOverlayTarget = usePanelRegistryStore((s) => s.mobileOverlayTarget);

  // ── Persistence ──
  const {
    saved: savedState,
    stateRef: persistRef,
    restoreItem,
  } = useModulePersistence<S>(moduleKey);

  // ── Detail open state ──
  const [detailOpen, setDetailOpen] = useState(
    !!savedState?.selectedItemId || !!savedState?.formMode,
  );

  // ── Visit tracking ──
  const addRecent = useWorkspaceStore((s) => s.addRecent);
  const addTab = useTabsStore((s) => s.addTab);

  useEffect(() => {
    const path = window.location.pathname;
    addRecent({ path, title, icon: iconName });
    addTab({ path, title, icon: iconName });
  }, [addRecent, addTab, title, iconName]);

  // ── Registration effect (mount/unmount) ──
  useEffect(() => {
    registerModulePanels({
      moduleKey,
      title,
      resolvedAccent,
      editorGroupId,
      hasSidebar,
      hasDetail,
      sidebarSections,
      detailPanelId,
      savedState,
      t,
    });
    restoreWorkspaceOrFilters(moduleKey, hasSidebar);

    return () =>
      cleanupModuleShell({ moduleKey, editorGroupId, hasSidebar, hasDetail, detailPanelId });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- store getters (usePanelRegistryStore.getState, registry.getById) are stable singletons, not reactive
  }, [moduleKey, title, resolvedAccent, editorGroupId]);

  // ── Sync detail open → store ──
  useEffect(() => {
    if (!hasDetail) return;
    const detailZone = usePanelRegistryStore.getState().getZoneForPanel(detailPanelId, 'secondary');
    if (detailOpen) {
      addToZone(detailZone, detailPanelId);
    } else {
      removeFromZone(detailZone, detailPanelId);
    }
  }, [detailOpen, detailPanelId, hasDetail, addToZone, removeFromZone]);

  // ── External close detection (zone closed externally → sync local state) ──
  const detailInZone = usePanelRegistryStore((s) => {
    const zone = s.getZoneForPanel(detailPanelId, 'secondary');
    const z = s.zones[zone];
    return z?.isOpen && z.stack.includes(detailPanelId);
  });
  const prevDetailInZoneRef = useRef(detailInZone);
  useEffect(() => {
    if (!hasDetail) return;
    const wasInZone = prevDetailInZoneRef.current;
    prevDetailInZoneRef.current = detailInZone;
    if (wasInZone && !detailInZone && detailOpen) {
      setDetailOpen(false);
    }
  }, [detailInZone, detailOpen, hasDetail]);

  // ── Close sidebar on mobile ──
  const closeSidebarIfMobile = useCallback(() => {
    if (!isDesktop) setSidebarOpen(false);
  }, [isDesktop, setSidebarOpen]);

  return useMemo(
    () => ({
      isDesktop,
      editorGroupId,
      detailOpen,
      setDetailOpen,
      detailPortalTarget,
      filterPortalTarget,
      mobileOverlayTarget,
      moduleKey,
      persistRef,
      savedState: savedState,
      restoreItem,
      registerToolbar,
      unregisterToolbar,
      closeSidebarIfMobile,
      accentColor: resolvedAccent,
    }),
    [
      isDesktop,
      editorGroupId,
      detailOpen,
      detailPortalTarget,
      filterPortalTarget,
      mobileOverlayTarget,
      moduleKey,
      persistRef,
      savedState,
      restoreItem,
      registerToolbar,
      unregisterToolbar,
      closeSidebarIfMobile,
      resolvedAccent,
    ],
  );
}
