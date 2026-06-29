import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

// ═══════════════════════════════════════════════════════════════════════════
// SIDEBAR MODE STORE - Dock vs Overlay for each sidebar
//
// 'dock'    → sidebar lives inside the resizable panel grid (default)
// 'overlay' → sidebar floats above the editor, click outside to dismiss
// 'pinned'  → floats above the editor but no backdrop, no dismiss on click outside
// ═══════════════════════════════════════════════════════════════════════════

export type SidebarMode = 'dock' | 'overlay' | 'pinned';
export type SidebarSide = 'left' | 'right';

/** Cycle order shared by every sidebar's toggle: dock → overlay → pinned → dock. */
const NEXT_SIDEBAR_MODE: Record<SidebarMode, SidebarMode> = {
  dock: 'overlay',
  overlay: 'pinned',
  pinned: 'dock',
};

interface SidebarModeState {
  /** Mode for the activity panel flyout */
  activityMode: SidebarMode;
  /** Mode for the primary sidebar */
  primaryMode: SidebarMode;
  /** Mode for the secondary sidebar */
  secondaryMode: SidebarMode;
  /** Physical side for the primary sidebar */
  primarySide: SidebarSide;
  /** Physical side for the secondary sidebar */
  secondarySide: SidebarSide;

  setActivityMode: (mode: SidebarMode) => void;
  setPrimaryMode: (mode: SidebarMode) => void;
  setSecondaryMode: (mode: SidebarMode) => void;
  setPrimarySide: (side: SidebarSide) => void;
  setSecondarySide: (side: SidebarSide) => void;
  toggleActivityMode: () => void;
  togglePrimaryMode: () => void;
  toggleSecondaryMode: () => void;
}

export const useSidebarModeStore = create<SidebarModeState>()(
  persist(
    (set) => ({
      activityMode: 'dock',
      primaryMode: 'dock',
      secondaryMode: 'dock',
      // AgDR-LOCAL-0026: Primary Side Bar defaults left, Secondary right
      // (VS Code workbench convention). Users can still relocate either.
      primarySide: 'left',
      secondarySide: 'right',

      setActivityMode: (mode) => set({ activityMode: mode }),
      setPrimaryMode: (mode) => set({ primaryMode: mode }),
      setSecondaryMode: (mode) => set({ secondaryMode: mode }),
      setPrimarySide: (side) => set({ primarySide: side }),
      setSecondarySide: (side) => set({ secondarySide: side }),
      toggleActivityMode: () => set((s) => ({ activityMode: NEXT_SIDEBAR_MODE[s.activityMode] })),
      togglePrimaryMode: () => set((s) => ({ primaryMode: NEXT_SIDEBAR_MODE[s.primaryMode] })),
      toggleSecondaryMode: () =>
        set((s) => ({ secondaryMode: NEXT_SIDEBAR_MODE[s.secondaryMode] })),
    }),
    {
      name: LOCAL_STORAGE_KEYS.sidebarMode,
      version: 4,
      // Build-phase, zero real users (AGENTS.local rewrite-over): no incremental
      // migration ladder — pre-v4 persisted state is discarded and rehydrated from
      // defaults (primarySide defaults to 'left' per AgDR-LOCAL-0026). Start a real,
      // additive migrate() here once real users land.
      migrate: () => ({}),
      // AgDR-0050 Tier-1: validate the rehydrated blob on every load (catches
      // current-version corruption that migrate misses) and reset on mismatch.
      merge: validatedMerge<SidebarModeState>(),
    },
  ),
);
