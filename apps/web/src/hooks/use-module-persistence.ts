import { useCallback, useEffect, useRef } from 'react';

import type { ActiveFilter, SortConfig } from '@/components/modules/types';
import { useWorkspaceStore } from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// USE MODULE PERSISTENCE - Automatic module state save/restore
//
// Generic typed hook: each layout/module defines its own state type.
// The store only persists JSON — type safety lives here.
//
// Usage :
//   const { saved, stateRef } = useModulePersistence<NotesState>('notes');
//   saved?.colorFilter  // ← type-safe, autocomplete
// ═══════════════════════════════════════════════════════════════════════════

// ── Pre-configured types for standard layouts ──

/** State persisted by ModulePageTemplate (bacteriology, mycology, support, etc.) */
export interface ModulePageState extends Record<string, unknown> {
  searchQuery?: string;
  activeFilters?: ActiveFilter[];
  sort?: SortConfig;
  selectedItemId?: number | string;
}

/** State persisted by CollectionLayout (notes, contacts, quickshare, etc.) */
export interface CrudListState extends Record<string, unknown> {
  searchQuery?: string;
  selectedItemId?: number | string;
  viewMode?: 'list' | 'create' | 'edit';
  formDraft?: Record<string, unknown>;
}

// ── Generic hook ──

export function useModulePersistence<T extends Record<string, unknown> = Record<string, unknown>>(
  moduleKey: string,
) {
  // Read the saved context once on mount.
  // generic-erasure at the workspace-store boundary: getModuleContext returns the
  // persisted Record<string, unknown>; the caller-supplied T is its claimed shape
  // and cannot be recovered from JSON without a runtime validator.
  const restoredContext = useWorkspaceStore.getState().getModuleContext(moduleKey) as T | undefined;
  const savedRef = useRef(restoredContext);

  // eslint-disable-next-line react-hooks/refs -- reads savedRef.current once at mount, stable for hook lifetime
  const saved = savedRef.current;

  // Ref that the layout continuously updates with its current state
  const stateRef = useRef<Partial<T>>({});

  // Auto-save on unmount
  useEffect(() => {
    const ref = stateRef;
    return () => {
      useWorkspaceStore.getState().saveModuleContext(moduleKey, ref.current);
    };
  }, [moduleKey]);

  // Helper to restore selectedItem from ID + loaded data
  // (T extends Record<string, unknown> → keyed indexing without a cast)
  const restoredItemId = saved?.selectedItemId;
  const hasRestoredRef = useRef(false);

  const restoreItem = useCallback(
    <I extends { id: number }>(
      items: I[] | undefined,
      setItem: (item: I) => void,
      onNotFound?: () => void,
    ) => {
      if (hasRestoredRef.current || !restoredItemId || !items?.length) return;
      hasRestoredRef.current = true;
      const item = items.find((i) => i.id === restoredItemId);
      if (item) setItem(item);
      else onNotFound?.();
    },
    [restoredItemId],
  );

  // eslint-disable-next-line react-hooks/refs -- stateRef returned intentionally for layout to update in effects/handlers
  return { saved, stateRef, restoreItem };
}
