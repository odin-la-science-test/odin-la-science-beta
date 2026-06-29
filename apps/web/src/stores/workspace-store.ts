import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { WorkspaceSnapshot } from '@/lib/workspace-snapshot';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

// ═══════════════════════════════════════════════════════════════════════════
// WORKSPACE STORE - Recents, pinned modules, and session-restore context
// Desktop only - Persisted in localStorage
// ═══════════════════════════════════════════════════════════════════════════

export interface RecentModule {
  path: string;
  title: string;
  icon: string;
  svgIcon?: string;
  timestamp: number;
  /** 'navigation' (default) or 'action' — actions are toggle/settings-type items */
  type?: 'navigation' | 'action';
}

/**
 * State persisted per module — opaque at the store level.
 * Each layout/module defines its own type via useModulePersistence<T>.
 * The store only serialises/deserialises JSON.
 */

export type ModuleContext = Record<string, unknown>;

export type LayoutMode = 'ide' | 'classic';

interface WorkspaceState {
  // Layout mode: classic (default) or IDE (advanced)
  layoutMode: LayoutMode;
  // Recent modules (max 6)
  recentModules: RecentModule[];
  // Pinned modules (max 6)
  pinnedModules: string[];
  // Context saved per module (scroll, filters, selection)
  moduleContexts: Record<string, ModuleContext>;
  // Layout snapshots per module (saved on module change)
  moduleSnapshots: Record<string, WorkspaceSnapshot>;
  // Global sidebar open
  globalSidebarOpen: boolean;
  // Tab bar visible
  tabBarVisible: boolean;
  // Focus Mode - hides all UI chrome
  focusMode: boolean;
  // Breadcrumbs - contextual breadcrumb trail
  showBreadcrumbs: boolean;
  // Status Bar - contextual info bar at the bottom
  statusBarVisible: boolean;
  // Menu Bar - top menu bar
  menuBarVisible: boolean;

  // Actions
  addRecent: (module: Omit<RecentModule, 'timestamp'>) => void;
  removeRecent: (path: string) => void;
  clearRecents: () => void;

  togglePin: (path: string) => void;
  isPinned: (path: string) => boolean;
  reorderPinned: (fromIndex: number, toIndex: number) => void;

  saveModuleContext: (path: string, context: Partial<ModuleContext>) => void;
  getModuleContext: (path: string) => ModuleContext | undefined;
  clearModuleContext: (path: string) => void;

  saveModuleSnapshot: (key: string, snapshot: WorkspaceSnapshot) => void;
  getModuleSnapshot: (key: string) => WorkspaceSnapshot | undefined;

  setGlobalSidebarOpen: (open: boolean) => void;
  toggleGlobalSidebar: () => void;

  setTabBarVisible: (visible: boolean) => void;
  toggleTabBar: () => void;

  setFocusMode: (enabled: boolean) => void;
  toggleFocusMode: () => void;

  setShowBreadcrumbs: (show: boolean) => void;
  toggleBreadcrumbs: () => void;

  setStatusBarVisible: (visible: boolean) => void;
  toggleStatusBar: () => void;

  setMenuBarVisible: (visible: boolean) => void;
  toggleMenuBar: () => void;

  setLayoutMode: (mode: LayoutMode) => void;

  /** Layout of the Tools panel when 2 groups are visible: 'stacked' or 'tabs' */
  sidebarFilterLayout: 'stacked' | 'tabs';
  toggleSidebarFilterLayout: () => void;
  /** Layout of the Detail panel when 2 groups are visible: 'stacked' or 'tabs' */
  sidebarDetailLayout: 'stacked' | 'tabs';
  toggleSidebarDetailLayout: () => void;
}

const MAX_RECENT = 10;
const MAX_PINNED = 6;

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      layoutMode: 'classic',
      recentModules: [],
      pinnedModules: [],
      moduleContexts: {},
      moduleSnapshots: {},
      globalSidebarOpen: true,
      tabBarVisible: true,
      focusMode: false,
      showBreadcrumbs: true,
      statusBarVisible: true,
      menuBarVisible: true,
      sidebarFilterLayout: 'stacked',
      sidebarDetailLayout: 'stacked',

      // ─── Recents ───
      addRecent: (module) => {
        set((state) => {
          // Do not add if already pinned (except actions)
          if (!module.type && state.pinnedModules.includes(module.path)) {
            return state;
          }

          // If already at the top of recents, do nothing (avoids re-renders)
          if (state.recentModules[0]?.path === module.path) {
            return state;
          }

          // Remove if already present in recents
          const filtered = state.recentModules.filter((m) => m.path !== module.path);

          // Add first with timestamp
          const newRecent: RecentModule = {
            ...module,
            timestamp: Date.now(),
          };

          // Limit to MAX_RECENT
          const newRecents = [newRecent, ...filtered].slice(0, MAX_RECENT);

          return { recentModules: newRecents };
        });
      },

      removeRecent: (path) => {
        set((state) => ({
          recentModules: state.recentModules.filter((m) => m.path !== path),
        }));
      },

      clearRecents: () => {
        set({ recentModules: [] });
      },

      // ─── Pinned ───
      togglePin: (path) => {
        set((state) => {
          const isPinned = state.pinnedModules.includes(path);

          if (isPinned) {
            // Remove from pinned
            return {
              pinnedModules: state.pinnedModules.filter((p) => p !== path),
            };
          } else {
            // Add to pinned (if not at max)
            if (state.pinnedModules.length >= MAX_PINNED) {
              return state; // Do not add if max reached
            }

            // Remove from recents if present
            const newRecents = state.recentModules.filter((m) => m.path !== path);

            return {
              pinnedModules: [...state.pinnedModules, path],
              recentModules: newRecents,
            };
          }
        });
      },

      isPinned: (path) => {
        return get().pinnedModules.includes(path);
      },

      reorderPinned: (fromIndex, toIndex) => {
        set((state) => {
          const newPinned = [...state.pinnedModules];
          const [removed] = newPinned.splice(fromIndex, 1);
          newPinned.splice(toIndex, 0, removed!);
          return { pinnedModules: newPinned };
        });
      },

      // ─── Module context ───
      saveModuleContext: (path, context) => {
        set((state) => ({
          moduleContexts: {
            ...state.moduleContexts,
            [path]: {
              ...state.moduleContexts[path],
              ...context,
            },
          },
        }));
      },

      getModuleContext: (path) => {
        return get().moduleContexts[path];
      },

      clearModuleContext: (path) => {
        set((state) => {
          const { [path]: _removed, ...rest } = state.moduleContexts;
          return { moduleContexts: rest };
        });
      },

      saveModuleSnapshot: (key, snapshot) => {
        set((state) => ({
          moduleSnapshots: { ...state.moduleSnapshots, [key]: snapshot },
        }));
      },

      getModuleSnapshot: (key) => {
        return get().moduleSnapshots[key];
      },

      // ─── Global sidebar ───
      setGlobalSidebarOpen: (open) => {
        set({ globalSidebarOpen: open });
      },

      toggleGlobalSidebar: () => {
        set((state) => ({ globalSidebarOpen: !state.globalSidebarOpen }));
      },

      // ─── Tab Bar ───
      setTabBarVisible: (visible) => {
        set({ tabBarVisible: visible });
      },

      toggleTabBar: () => {
        set((state) => ({ tabBarVisible: !state.tabBarVisible }));
      },

      // ─── Focus Mode ───
      setFocusMode: (enabled) => {
        set({ focusMode: enabled });
      },

      toggleFocusMode: () => {
        set((state) => ({ focusMode: !state.focusMode }));
      },

      // ─── Breadcrumbs ───
      setShowBreadcrumbs: (show) => {
        set({ showBreadcrumbs: show });
      },

      toggleBreadcrumbs: () => {
        set((state) => ({ showBreadcrumbs: !state.showBreadcrumbs }));
      },

      // ─── Status Bar ───
      setStatusBarVisible: (visible) => {
        set({ statusBarVisible: visible });
      },

      toggleStatusBar: () => {
        set((state) => ({ statusBarVisible: !state.statusBarVisible }));
      },

      // ─── Menu Bar ───
      setMenuBarVisible: (visible) => {
        set({ menuBarVisible: visible });
      },

      toggleMenuBar: () => {
        set((state) => ({ menuBarVisible: !state.menuBarVisible }));
      },

      // ─── Layout Mode ───
      setLayoutMode: (mode) => {
        set({ layoutMode: mode });
      },

      // ─── Sidebar Filter Layout ───
      toggleSidebarFilterLayout: () => {
        set((state) => ({
          sidebarFilterLayout: state.sidebarFilterLayout === 'stacked' ? 'tabs' : 'stacked',
        }));
      },

      // ─── Sidebar Detail Layout ───
      toggleSidebarDetailLayout: () => {
        set((state) => ({
          sidebarDetailLayout: state.sidebarDetailLayout === 'stacked' ? 'tabs' : 'stacked',
        }));
      },
    }),
    {
      name: LOCAL_STORAGE_KEYS.workspace,
      version: 3,
      // Build-phase, zero real users (AGENTS.local rewrite-over): no incremental
      // migration ladder — any persisted state below v3 is discarded and rehydrated
      // from defaults. Start a real, additive migrate() here once real users land.
      migrate: () => ({}),
      // AgDR-0050 Tier-1: validate the rehydrated blob on every load (catches
      // current-version corruption that migrate misses) and reset on mismatch.
      merge: validatedMerge<WorkspaceState>(),
    },
  ),
);
