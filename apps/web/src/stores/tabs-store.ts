import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { randomBase36 } from '@/lib/random-id';

// ═══════════════════════════════════════════════════════════════════════════
// TABS STORE - Professional tab system
// Desktop only - Persisted in localStorage
// Types & constants live in tabs-types.ts
// ═══════════════════════════════════════════════════════════════════════════
import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';
import type { Tab, TabGroup } from './tabs-types';
import { generateTabId, MAX_CLOSED_HISTORY } from './tabs-types';

// Re-export types so existing consumers keep working
export type { Tab, TabGroup, TabGroupColorId } from './tabs-types';
export { TAB_GROUP_COLORS } from './tabs-types';

interface TabsState {
  // Open tabs
  tabs: Tab[];
  // Active tab ID
  activeTabId: string | null;
  // Last active tab ID (for Alt+Q ping-pong)
  lastActiveTabId: string | null;
  // Closed tab history for restoration (max 10)
  closedTabs: Tab[];
  // Tab groups
  groups: TabGroup[];

  // Actions
  addTab: (tab: Omit<Tab, 'id'>) => string;
  removeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, updates: Partial<Tab>) => void;
  reorderTabs: (fromIndex: number, toIndex: number) => void;

  // Pinning
  pinTab: (id: string) => void;
  unpinTab: (id: string) => void;
  togglePinTab: (id: string) => void;

  // Tab groups
  createGroup: (label: string, color: string) => string;
  removeGroup: (groupId: string) => void;
  assignTabToGroup: (tabId: string, groupId: string | null) => void;
  renameGroup: (groupId: string, label: string) => void;
  recolorGroup: (groupId: string, color: string) => void;

  // Navigation
  goToNextTab: () => void;
  goToPreviousTab: () => void;
  goToTab: (index: number) => void;
  goToLastTab: () => void;

  // Restoration
  restoreLastClosedTab: () => Tab | null;
  clearClosedTabs: () => void;

  // Utilities
  getTabByPath: (path: string) => Tab | undefined;
  isTabOpen: (path: string) => boolean;
  getActiveTab: () => Tab | undefined;
  closeOtherTabs: (id: string) => void;
  closeTabsToRight: (id: string) => void;
  closeAllTabs: () => void;
}

export const useTabsStore = create<TabsState>()(
  persist(
    (set, get) => ({
      tabs: [],
      activeTabId: null,
      lastActiveTabId: null,
      closedTabs: [],
      groups: [],

      // ─── Add a tab ───
      addTab: (tabData) => {
        const state = get();

        // If the tab already exists, activate it
        const existingTab = state.tabs.find((t) => t.path === tabData.path);
        if (existingTab) {
          // Don't overwrite lastActiveTabId if this tab is already active
          if (existingTab.id === state.activeTabId) return existingTab.id;
          set({ activeTabId: existingTab.id, lastActiveTabId: state.activeTabId });
          return existingTab.id;
        }

        // Create the new tab
        const newTab: Tab = {
          id: generateTabId(),
          ...tabData,
        };

        set((s) => ({
          tabs: [...s.tabs, newTab],
          activeTabId: newTab.id,
          lastActiveTabId: s.activeTabId,
        }));

        return newTab.id;
      },

      // ─── Remove a tab ───
      removeTab: (id) => {
        set((state) => {
          const tabIndex = state.tabs.findIndex((t) => t.id === id);
          if (tabIndex === -1) return state;

          const tabToClose = state.tabs[tabIndex]!;
          // Pinned tabs cannot be closed via removeTab — must unpin first
          if (tabToClose.pinned) return state;
          const newTabs = state.tabs.filter((t) => t.id !== id);

          // Determine the new active tab
          let newActiveId = state.activeTabId;
          let newLastActiveId = state.lastActiveTabId;

          // If we're closing the lastActive tab, clear it
          if (state.lastActiveTabId === id) {
            newLastActiveId = null;
          }

          if (state.activeTabId === id) {
            if (newTabs.length > 0) {
              // Prefer switching to the last active tab if it still exists
              if (newLastActiveId && newTabs.some((t) => t.id === newLastActiveId)) {
                newActiveId = newLastActiveId;
                newLastActiveId = null;
              } else {
                // Activate the previous or next tab
                const newIndex = Math.min(tabIndex, newTabs.length - 1);
                newActiveId = newTabs[newIndex]!.id;
              }
            } else {
              newActiveId = null;
            }
          }

          return {
            tabs: newTabs,
            activeTabId: newActiveId,
            lastActiveTabId: newLastActiveId,
            closedTabs: [tabToClose, ...state.closedTabs].slice(0, MAX_CLOSED_HISTORY),
          };
        });
      },

      // ─── Activate a tab ───
      setActiveTab: (id) => {
        const state = get();
        if (state.tabs.some((t) => t.id === id) && id !== state.activeTabId) {
          set({ activeTabId: id, lastActiveTabId: state.activeTabId });
        }
      },

      // ─── Update a tab ───
      updateTab: (id, updates) => {
        set((state) => ({
          tabs: state.tabs.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        }));
      },

      // ─── Reorder tabs ───
      reorderTabs: (fromIndex, toIndex) => {
        set((state) => {
          const newTabs = [...state.tabs];
          const [removed] = newTabs.splice(fromIndex, 1);
          newTabs.splice(toIndex, 0, removed!);
          return { tabs: newTabs };
        });
      },

      // ─── Pinning ───
      pinTab: (id) => {
        set((state) => {
          const tabs = state.tabs.map((t) => (t.id === id ? { ...t, pinned: true } : t));
          // Move pinned tab to end of pinned section
          const pinned = tabs.filter((t) => t.pinned);
          const unpinned = tabs.filter((t) => !t.pinned);
          return { tabs: [...pinned, ...unpinned] };
        });
      },

      unpinTab: (id) => {
        set((state) => {
          const tabs = state.tabs.map((t) => (t.id === id ? { ...t, pinned: false } : t));
          // Maintain order: pinned first, then unpinned
          const pinned = tabs.filter((t) => t.pinned);
          const unpinned = tabs.filter((t) => !t.pinned);
          return { tabs: [...pinned, ...unpinned] };
        });
      },

      togglePinTab: (id) => {
        const tab = get().tabs.find((t) => t.id === id);
        if (tab?.pinned) {
          get().unpinTab(id);
        } else {
          get().pinTab(id);
        }
      },

      // ─── Tab Groups ───
      createGroup: (label, color) => {
        const groupId = `group-${Date.now()}-${randomBase36(5)}`;
        set((state) => ({
          groups: [...state.groups, { id: groupId, label, color }],
        }));
        return groupId;
      },

      removeGroup: (groupId) => {
        set((state) => ({
          groups: state.groups.filter((g) => g.id !== groupId),
          tabs: state.tabs.map((t) => (t.groupId === groupId ? { ...t, groupId: null } : t)),
        }));
      },

      assignTabToGroup: (tabId, groupId) => {
        set((state) => ({
          tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, groupId } : t)),
        }));
      },

      renameGroup: (groupId, label) => {
        set((state) => ({
          groups: state.groups.map((g) => (g.id === groupId ? { ...g, label } : g)),
        }));
      },

      recolorGroup: (groupId, color) => {
        set((state) => ({
          groups: state.groups.map((g) => (g.id === groupId ? { ...g, color } : g)),
        }));
      },

      // ─── Navigation ───
      goToNextTab: () => {
        const state = get();
        if (state.tabs.length <= 1) return;

        const currentIndex = state.tabs.findIndex((t) => t.id === state.activeTabId);
        const nextIndex = (currentIndex + 1) % state.tabs.length;
        set({ activeTabId: state.tabs[nextIndex]!.id, lastActiveTabId: state.activeTabId });
      },

      goToPreviousTab: () => {
        const state = get();
        if (state.tabs.length <= 1) return;

        const currentIndex = state.tabs.findIndex((t) => t.id === state.activeTabId);
        const prevIndex = currentIndex <= 0 ? state.tabs.length - 1 : currentIndex - 1;
        set({ activeTabId: state.tabs[prevIndex]!.id, lastActiveTabId: state.activeTabId });
      },

      goToTab: (index) => {
        const state = get();
        if (index >= 0 && index < state.tabs.length) {
          set({ activeTabId: state.tabs[index]!.id, lastActiveTabId: state.activeTabId });
        }
      },

      // ─── Ping-pong: switch to the last active tab (Alt+Tab style) ───
      goToLastTab: () => {
        const state = get();
        if (!state.lastActiveTabId) return;
        // Only switch if the last tab still exists
        if (state.tabs.some((t) => t.id === state.lastActiveTabId)) {
          set({
            activeTabId: state.lastActiveTabId,
            lastActiveTabId: state.activeTabId,
          });
        }
      },

      // ─── Restoration ───
      restoreLastClosedTab: () => {
        const state = get();
        const [tabToRestore, ...remainingClosed] = state.closedTabs;
        if (!tabToRestore) return null;

        // Check if a tab with the same path already exists
        const existingTab = state.tabs.find((t) => t.path === tabToRestore.path);
        if (existingTab) {
          set({
            activeTabId: existingTab.id,
            lastActiveTabId: state.activeTabId,
            closedTabs: remainingClosed,
          });
          return existingTab;
        }

        // Restore the tab
        const restoredTab: Tab = {
          ...tabToRestore,
          id: generateTabId(),
        };

        set({
          tabs: [...state.tabs, restoredTab],
          activeTabId: restoredTab.id,
          lastActiveTabId: state.activeTabId,
          closedTabs: remainingClosed,
        });

        return restoredTab;
      },

      clearClosedTabs: () => {
        set({ closedTabs: [] });
      },

      // ─── Utilities ───
      getTabByPath: (path) => {
        return get().tabs.find((t) => t.path === path);
      },

      isTabOpen: (path) => {
        return get().tabs.some((t) => t.path === path);
      },

      getActiveTab: () => {
        const state = get();
        return state.tabs.find((t) => t.id === state.activeTabId);
      },

      closeOtherTabs: (id) => {
        set((state) => {
          const tabToKeep = state.tabs.find((t) => t.id === id);
          if (!tabToKeep) return state;

          const tabsToClose = state.tabs.filter((t) => t.id !== id);

          return {
            tabs: [tabToKeep],
            activeTabId: id,
            lastActiveTabId: null,
            closedTabs: [...tabsToClose, ...state.closedTabs].slice(0, MAX_CLOSED_HISTORY),
          };
        });
      },

      closeTabsToRight: (id) => {
        set((state) => {
          const tabIndex = state.tabs.findIndex((t) => t.id === id);
          if (tabIndex === -1) return state;

          const tabsToKeep = state.tabs.slice(0, tabIndex + 1);
          const tabsToClose = state.tabs.slice(tabIndex + 1).filter((t) => !t.pinned);

          // If the active tab is being closed, activate the clicked tab
          const activeIsClosing = tabsToClose.some((t) => t.id === state.activeTabId);

          return {
            tabs: [...tabsToKeep, ...state.tabs.slice(tabIndex + 1).filter((t) => t.pinned)],
            activeTabId: activeIsClosing ? id : state.activeTabId,
            lastActiveTabId: activeIsClosing ? null : state.lastActiveTabId,
            closedTabs: [...tabsToClose, ...state.closedTabs].slice(0, MAX_CLOSED_HISTORY),
          };
        });
      },

      closeAllTabs: () => {
        set((state) => ({
          tabs: state.tabs.filter((t) => t.pinned), // Keep pinned tabs
          activeTabId: state.tabs.find((t) => t.pinned)?.id ?? null,
          lastActiveTabId: null,
          closedTabs: [...state.tabs.filter((t) => !t.pinned), ...state.closedTabs].slice(
            0,
            MAX_CLOSED_HISTORY,
          ),
        }));
      },
    }),
    {
      name: LOCAL_STORAGE_KEYS.tabs,
      merge: validatedMerge<TabsState>(),
      version: 2,
      // AgDR-0050: persist genuine tab state only. `lastActiveTabId` is the
      // transient Alt-Tab ping-pong pointer — restoring it across a reload is
      // meaningless (no previous tab was just visited), so it is not persisted.
      partialize: (state) => ({
        tabs: state.tabs,
        activeTabId: state.activeTabId,
        closedTabs: state.closedTabs,
        groups: state.groups,
      }),
    },
  ),
);
