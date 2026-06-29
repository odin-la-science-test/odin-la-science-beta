import { useActivityBarStore } from './activity-bar-store';
import { useBottomPanelStore } from './bottom-panel-store';
import { useDashboardStore } from './dashboard-store';
import type { ProfileSnapshot } from './profiles-store';
import { useProfilesStore } from './profiles-store';
import { useSidebarModeStore } from './sidebar-mode-store';
import { useTabsStore } from './tabs-store';
import { useThemeStore } from './theme-store';
import { useWorkspaceStore } from './workspace-store';

// ═══════════════════════════════════════════════════════════════════════════
// PROFILES UTILS — Centralised helpers for profile snapshots
//
// captureSnapshot() / applySnapshot() are used by UserMenu, ActivityBar,
// CommandPalette, Settings. Import these instead of duplicating store wiring.
//
// Auto-save: a cross-store subscriber watches theme, workspace,
// activityBar, dashboard & tabs stores and silently updates the
// active profile's snapshot whenever any of them change.
// ═══════════════════════════════════════════════════════════════════════════

/** Capture the current workspace state into a ProfileSnapshot */
export function captureSnapshot(): ProfileSnapshot {
  const theme = useThemeStore.getState();
  const workspace = useWorkspaceStore.getState();
  const activityBar = useActivityBarStore.getState();
  const dashboard = useDashboardStore.getState();
  const tabs = useTabsStore.getState();
  return {
    themePreset: theme.themePreset,
    density: theme.density,
    fontSize: theme.fontSize,
    layoutMode: workspace.layoutMode,
    globalSidebarOpen: workspace.globalSidebarOpen,
    tabBarVisible: workspace.tabBarVisible,
    showBreadcrumbs: workspace.showBreadcrumbs,
    statusBarVisible: workspace.statusBarVisible,
    menuBarVisible: workspace.menuBarVisible,
    activityBarVisible: activityBar.activityBarVisible,
    activityBarItems: activityBar.items,
    activityBarPosition: activityBar.position,
    dashboardWidgets: dashboard.widgets,
    dashboardShortcuts: dashboard.customShortcuts,
    bottomPanelVisible: useBottomPanelStore.getState().visible,
    bottomPanelAlignment: useBottomPanelStore.getState().alignment,
    primarySidebarMode: useSidebarModeStore.getState().primaryMode,
    secondarySidebarMode: useSidebarModeStore.getState().secondaryMode,
    openTabs: tabs.tabs,
    activeTabId: tabs.activeTabId,
  };
}

/** Apply a ProfileSnapshot to all stores */
export function applySnapshot(snapshot: ProfileSnapshot): void {
  _applyingSnapshot = true;
  try {
    // Theme
    const ts = useThemeStore.getState();
    ts.setThemePreset(snapshot.themePreset);
    ts.setDensity(snapshot.density);
    ts.setFontSize(snapshot.fontSize);

    // Workspace layout
    const ws = useWorkspaceStore.getState();
    if (snapshot.layoutMode) {
      ws.setLayoutMode(snapshot.layoutMode);
    }
    ws.setGlobalSidebarOpen(snapshot.globalSidebarOpen);
    ws.setTabBarVisible(snapshot.tabBarVisible);
    if (snapshot.showBreadcrumbs !== undefined) {
      ws.setShowBreadcrumbs(snapshot.showBreadcrumbs);
    }
    if (snapshot.statusBarVisible !== undefined) {
      ws.setStatusBarVisible(snapshot.statusBarVisible);
    }
    if (snapshot.menuBarVisible !== undefined) {
      ws.setMenuBarVisible(snapshot.menuBarVisible);
    }

    // Activity Bar
    useActivityBarStore.getState().setActivityBarVisible(snapshot.activityBarVisible);
    if (snapshot.activityBarItems?.length) {
      useActivityBarStore.setState({ items: snapshot.activityBarItems });
    }
    if (snapshot.activityBarPosition) {
      useActivityBarStore.getState().setPosition(snapshot.activityBarPosition);
    }

    // Dashboard
    if (snapshot.dashboardWidgets?.length) {
      useDashboardStore.setState({ widgets: snapshot.dashboardWidgets });
    }
    if (snapshot.dashboardShortcuts?.length) {
      useDashboardStore.setState({ customShortcuts: snapshot.dashboardShortcuts });
    }

    // Bottom Panel
    if (snapshot.bottomPanelVisible !== undefined) {
      useBottomPanelStore.getState().setVisible(snapshot.bottomPanelVisible);
    }
    if (snapshot.bottomPanelAlignment) {
      useBottomPanelStore.getState().setAlignment(snapshot.bottomPanelAlignment);
    }

    // Sidebar Modes
    if (snapshot.primarySidebarMode) {
      useSidebarModeStore.getState().setPrimaryMode(snapshot.primarySidebarMode);
    }
    if (snapshot.secondarySidebarMode) {
      useSidebarModeStore.getState().setSecondaryMode(snapshot.secondarySidebarMode);
    }

    // Tabs
    if (snapshot.openTabs) {
      useTabsStore.setState({ tabs: snapshot.openTabs, activeTabId: snapshot.activeTabId ?? null });
    }
  } finally {
    // Release guard after a tick so any synchronous subscriber fires get suppressed
    setTimeout(() => {
      _applyingSnapshot = false;
    }, 50);
  }
}

// ─── Auto-save: silently update active profile when stores change ───

let _autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let _subscribed = false;
let _applyingSnapshot = false; // guard: don't auto-save while switching profiles

/** Debounced auto-save of the active profile snapshot */
function scheduleAutoSave() {
  if (_applyingSnapshot) return;
  if (_autoSaveTimer) clearTimeout(_autoSaveTimer);
  _autoSaveTimer = setTimeout(() => {
    if (_applyingSnapshot) return;
    const { activeProfileId } = useProfilesStore.getState();
    if (!activeProfileId) return;
    const snap = captureSnapshot();
    useProfilesStore.getState().updateProfileSnapshot(activeProfileId, snap);
  }, 2000);
}

/**
 * Subscribe to a store, ignoring the first fire (the hydration replay) and
 * scheduling an auto-save on every subsequent change. Shared across all the
 * profile-relevant stores so the skip-first-fire logic has one home.
 */
function subscribeAfterHydration(store: { subscribe: (listener: () => void) => void }) {
  let ready = false;
  store.subscribe(() => {
    if (!ready) {
      ready = true;
      return;
    }
    scheduleAutoSave();
  });
}

/** Subscribe to all relevant stores so that the active profile auto-saves. */
export function initAutoSave() {
  if (_subscribed) return;
  _subscribed = true;

  // Small delay to let all stores hydrate from localStorage
  setTimeout(() => {
    subscribeAfterHydration(useThemeStore);
    subscribeAfterHydration(useWorkspaceStore);
    subscribeAfterHydration(useActivityBarStore);
    subscribeAfterHydration(useDashboardStore);
    subscribeAfterHydration(useTabsStore);
  }, 500);
}

// Kick off auto-save subscriptions on first import of this module. The @/stores
// barrel re-exports captureSnapshot/applySnapshot from here, so this module is
// evaluated as soon as any store is imported — the same point at which
// profiles-store used to trigger it (before that store↔utils cycle was broken).
// initAutoSave() is idempotent via its internal _subscribed guard.
initAutoSave();
