import { create } from 'zustand';

import type { ComparisonConfig } from '@/components/modules/shared/comparison-types';

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON STORE — Shared state for the comparison bottom panel tab
//
// CollectionLayout sets the items/config when entering comparison mode.
// ComparisonTabContent reads them to render inside the bottom panel.
// This decouples the comparison UI from CollectionLayout's props.
// ═══════════════════════════════════════════════════════════════════════════

export type ComparisonItem = Record<string, unknown> & { id: number };

interface ComparisonState {
  /** Items to compare */
  items: ComparisonItem[];
  /** Comparison config (fields, title, etc.) */
  config: ComparisonConfig<ComparisonItem> | null;
  /** Callback to remove an item from comparison */
  onRemoveItem: ((id: string | number) => void) | null;
  /** Whether comparison mode is active */
  isActive: boolean;

  /** Open comparison with items and config */
  open: (
    items: ComparisonItem[],
    config: ComparisonConfig<ComparisonItem>,
    onRemoveItem?: (id: string | number) => void,
  ) => void;
  /** Close comparison */
  close: () => void;
  /** Update items (e.g. when selection changes while panel is open) */
  setItems: (items: ComparisonItem[]) => void;
}

export const useComparisonStore = create<ComparisonState>()((set) => ({
  items: [],
  config: null,
  onRemoveItem: null,
  isActive: false,

  open: (items, config, onRemoveItem) =>
    set({ items, config, onRemoveItem: onRemoveItem ?? null, isActive: true }),

  close: () => set({ isActive: false }),

  setItems: (items) => set({ items }),
}));
