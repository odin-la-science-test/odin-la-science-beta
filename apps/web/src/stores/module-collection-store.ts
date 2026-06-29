import { create } from 'zustand';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE COLLECTION STORE — Active collection per module
//
// Tracks which collection is currently active for each module.
// The actual collection data comes from React Query (useCollections hook).
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleCollectionState {
  /** Map of moduleKey -> active collectionId */
  activeCollectionIds: Record<string, number | null>;

  /** Set the active collection for a module */
  setActiveCollection: (moduleKey: string, collectionId: number | null) => void;

  /** Get the active collection ID for a module (null = default) */
  getActiveCollectionId: (moduleKey: string) => number | null;
}

export const useModuleCollectionStore = create<ModuleCollectionState>((set, get) => ({
  activeCollectionIds: {},

  setActiveCollection: (moduleKey, collectionId) =>
    set((state) => ({
      activeCollectionIds: { ...state.activeCollectionIds, [moduleKey]: collectionId },
    })),

  getActiveCollectionId: (moduleKey) => get().activeCollectionIds[moduleKey] ?? null,
}));
