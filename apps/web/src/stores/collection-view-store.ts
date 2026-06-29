import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION VIEW STORE (AgDR-LOCAL-0021 + AgDR-0207 trip-wire (a))
// Per-(user, collection) persistence of the chosen view. Keyed by a
// `collectionKey` (e.g. moduleId, or `moduleId:collectionId` when a module hosts
// several collections). The view id is a `string` — one of the 6 standard
// catalogue views (AgDR-0207) OR a module-specific custom view id registered via
// `registerView` — so the catalogue is genuinely open per consumer. Additive:
// the historical global `useViewStore` (table | cards) stays until modules
// migrate onto the declared `collection` capability.
// ═══════════════════════════════════════════════════════════════════════════

interface CollectionViewState {
  /** Chosen view id per collection key (standard or custom). */
  byCollection: Record<string, string>;
  /** Persist the chosen view for a collection. */
  setView: (collectionKey: string, view: string) => void;
}

export const useCollectionViewStore = create<CollectionViewState>()(
  persist(
    (set) => ({
      byCollection: {},
      setView: (collectionKey, view) =>
        set((state) => ({
          byCollection: { ...state.byCollection, [collectionKey]: view },
        })),
    }),
    {
      name: LOCAL_STORAGE_KEYS.collectionView,
      version: 0,
      merge: validatedMerge<CollectionViewState>(),
    },
  ),
);

/**
 * Subscribe to the persisted view for one collection (re-renders on change),
 * falling back to `fallback` (typically `collection.views[0]`) when unset.
 */
export function useCollectionView(collectionKey: string, fallback: string): string {
  return useCollectionViewStore((s) => s.byCollection[collectionKey] ?? fallback);
}
