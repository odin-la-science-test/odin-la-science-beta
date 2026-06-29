import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

// ═══════════════════════════════════════════════════════════════════════════
// EDITOR GROUPS STORE - VS Code-style multi-module split view
// Allows viewing 2 modules side-by-side in a split layout.
// Each group has its own active tab. The router follows the focused group.
// Persisted in localStorage
// ═══════════════════════════════════════════════════════════════════════════

export type SplitDirection = 'horizontal' | 'vertical';

export interface EditorGroup {
  id: string;
  /** Tab ID currently active in this group */
  activeTabId: string | null;
  /** Tab IDs assigned to this group */
  tabIds: string[];
}

interface EditorGroupsState {
  /** Whether split view is active */
  splitActive: boolean;
  /** Split direction */
  splitDirection: SplitDirection;
  /** Editor groups (1 = normal, 2 = split) */
  groups: EditorGroup[];
  /** ID of the focused (active) group */
  focusedGroupId: string;
  /** Panel sizes as percentages (persisted) */
  panelSizes: number[];

  // Actions
  enableSplit: (direction?: SplitDirection) => void;
  disableSplit: () => void;
  toggleSplit: () => void;
  setSplitDirection: (direction: SplitDirection) => void;
  setFocusedGroup: (groupId: string) => void;
  moveTabToGroup: (tabId: string, targetGroupId: string) => void;
  setGroupActiveTab: (groupId: string, tabId: string) => void;
  addTabToGroup: (groupId: string, tabId: string) => void;
  removeTabFromGroup: (groupId: string, tabId: string) => void;
  setPanelSizes: (sizes: number[]) => void;
}

const DEFAULT_GROUP_ID = 'main';
const SPLIT_GROUP_ID = 'split';

function applyMoveTabToGroup(g: EditorGroup, tabId: string, targetGroupId: string): EditorGroup {
  const filtered = g.tabIds.filter((id) => id !== tabId);
  const wasActive = g.activeTabId === tabId;
  let activeTabId: string | null;
  if (g.id === targetGroupId) {
    activeTabId = tabId;
  } else if (wasActive) {
    activeTabId = filtered[0] ?? null;
  } else {
    activeTabId = g.activeTabId;
  }
  return {
    ...g,
    tabIds: g.id === targetGroupId ? [...filtered, tabId] : filtered,
    activeTabId,
  };
}

function applyRemoveTabFromGroup(g: EditorGroup, groupId: string, tabId: string): EditorGroup {
  if (g.id !== groupId) return g;
  const newTabIds = g.tabIds.filter((id) => id !== tabId);
  return {
    ...g,
    tabIds: newTabIds,
    activeTabId: g.activeTabId === tabId ? (newTabIds[0] ?? null) : g.activeTabId,
  };
}

const createDefaultGroups = (): EditorGroup[] => [
  { id: DEFAULT_GROUP_ID, activeTabId: null, tabIds: [] },
];

export const useEditorGroupsStore = create<EditorGroupsState>()(
  persist(
    (set, get) => ({
      splitActive: false,
      splitDirection: 'horizontal',
      groups: createDefaultGroups(),
      focusedGroupId: DEFAULT_GROUP_ID,
      panelSizes: [50, 50],

      enableSplit: (direction) => {
        const state = get();
        if (state.splitActive) return;

        const newDir = direction ?? state.splitDirection;
        const mainGroup = state.groups.find((g) => g.id === DEFAULT_GROUP_ID);

        set({
          splitActive: true,
          splitDirection: newDir,
          groups: [
            mainGroup ?? { id: DEFAULT_GROUP_ID, activeTabId: null, tabIds: [] },
            { id: SPLIT_GROUP_ID, activeTabId: null, tabIds: [] },
          ],
        });
      },

      disableSplit: () => {
        const state = get();
        const mainGroup = state.groups.find((g) => g.id === DEFAULT_GROUP_ID);
        const splitGroup = state.groups.find((g) => g.id === SPLIT_GROUP_ID);

        // Merge split tabs back into main
        const mergedTabIds = [...(mainGroup?.tabIds ?? []), ...(splitGroup?.tabIds ?? [])];

        set({
          splitActive: false,
          focusedGroupId: DEFAULT_GROUP_ID,
          groups: [
            {
              id: DEFAULT_GROUP_ID,
              activeTabId: mainGroup?.activeTabId ?? splitGroup?.activeTabId ?? null,
              tabIds: mergedTabIds,
            },
          ],
        });
      },

      toggleSplit: () => {
        const state = get();
        if (state.splitActive) {
          state.disableSplit();
        } else {
          state.enableSplit();
        }
      },

      setSplitDirection: (direction) => set({ splitDirection: direction }),

      setFocusedGroup: (groupId) => set({ focusedGroupId: groupId }),

      moveTabToGroup: (tabId, targetGroupId) => {
        set((state) => ({
          groups: state.groups.map((g) => applyMoveTabToGroup(g, tabId, targetGroupId)),
          focusedGroupId: targetGroupId,
        }));
      },

      setGroupActiveTab: (groupId, tabId) => {
        set((state) => ({
          groups: state.groups.map((g) => (g.id === groupId ? { ...g, activeTabId: tabId } : g)),
        }));
      },

      addTabToGroup: (groupId, tabId) => {
        set((state) => ({
          groups: state.groups.map((g) => {
            if (g.id !== groupId) return g;
            if (g.tabIds.includes(tabId)) return { ...g, activeTabId: tabId };
            return { ...g, tabIds: [...g.tabIds, tabId], activeTabId: tabId };
          }),
        }));
      },

      removeTabFromGroup: (groupId, tabId) => {
        set((state) => ({
          groups: state.groups.map((g) => applyRemoveTabFromGroup(g, groupId, tabId)),
        }));
      },

      setPanelSizes: (sizes) => set({ panelSizes: sizes }),
    }),
    {
      name: LOCAL_STORAGE_KEYS.editorGroups,
      merge: validatedMerge<EditorGroupsState>(),
      version: 1,
    },
  ),
);
