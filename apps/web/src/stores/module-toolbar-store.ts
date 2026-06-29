import { create } from 'zustand';

import type { ModuleAction } from '@/lib/module-registry/types';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE TOOLBAR STORE
//
// Registers the active module's toolbar/menu actions so shell-level
// components (ModuleToolbar, Menu Bar, ModuleHeader) can display them
// generically without knowing which module is active.
//
// Each module registers on mount and unregisters on unmount.
// Only ONE module can be registered at a time (single page active).
//
// Actions use the ModuleAction interface from module-registry/types.ts:
//   - category/priority/context: the descriptor that *derives* the surface
//     (Module Action Band primary/overflow, contextual bar, …) — AgDR-LOCAL-0025
//   - mobile: whether to show in ModuleHeader overflow menu
//   - isActive/isDisabled: reactive state callbacks
// ═══════════════════════════════════════════════════════════════════════════

export interface ModuleToolbarRegistration {
  moduleKey: string;
  actions: ModuleAction[];
}

/** Config for inline toolbar search (when no sidebar exists) */
export interface ToolbarSearchConfig {
  query: string;
  setQuery: (v: string) => void;
  placeholder: string;
}

interface ModuleToolbarState {
  registration: ModuleToolbarRegistration | null;

  /** Toolbar search config — set when search should appear inline in toolbar */
  toolbarSearch: ToolbarSearchConfig | null;
  /** Set or clear toolbar search */
  setToolbarSearch: (config: ToolbarSearchConfig | null) => void;

  register: (reg: ModuleToolbarRegistration) => void;
  update: (moduleKey: string, partial: Partial<ModuleToolbarRegistration>) => void;
  unregister: (moduleKey: string) => void;
}

export const useModuleToolbarStore = create<ModuleToolbarState>()((set) => ({
  registration: null,
  toolbarSearch: null,

  setToolbarSearch: (config) => set({ toolbarSearch: config }),

  register: (reg) => set({ registration: reg }),

  update: (moduleKey, partial) =>
    set((state) => {
      if (state.registration?.moduleKey !== moduleKey) return state;
      return { registration: { ...state.registration, ...partial } };
    }),

  unregister: (moduleKey) =>
    set((state) => {
      if (state.registration?.moduleKey !== moduleKey) return state;
      return { registration: null };
    }),
}));
