import { createContext, useContext } from 'react';

import { MUNIN_PRIMARY } from '@/lib/accent-colors';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE LAYOUT CONTEXT
//
// Extracted from module-layout.tsx so that the layout subcomponents
// (module-header, module-sidebar) can consume the context without importing
// module-layout.tsx itself — which lazy-imports them back, forming an import
// cycle (no-circular, AgDR-0023 dependency-cruiser invariant). The Provider is
// still wired by <ModuleLayout> in module-layout.tsx.
// ═══════════════════════════════════════════════════════════════════════════

export interface ModuleLayoutContextValue {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  detailOpen: boolean;
  setDetailOpen: (open: boolean) => void;
  accentColor: string;
}

export const ModuleLayoutContext = createContext<ModuleLayoutContextValue | null>(null);

export function useModuleLayout() {
  const context = useContext(ModuleLayoutContext);
  if (!context) {
    const fallback: ModuleLayoutContextValue = {
      sidebarOpen: false,
      setSidebarOpen: () => undefined,
      detailOpen: false,
      setDetailOpen: () => undefined,
      accentColor: MUNIN_PRIMARY,
    };
    return fallback;
  }
  return context;
}
