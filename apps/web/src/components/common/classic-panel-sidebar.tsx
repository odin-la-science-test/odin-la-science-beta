import { useMemo } from 'react';

import { usePanelRenderer } from '@/components/common/app-panel-bridge';
import { UnifiedSidebarContext } from '@/components/common/sidebar/sidebar-context';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

// ═══════════════════════════════════════════════════════════════════════════
// CLASSIC PANEL SIDEBAR — Single right sidebar for classic mode
//
// Shows one panel at a time, chosen contextually:
//   - Detail panel when an entity is selected (reads module-detail-store directly)
//   - Filters panel (primary zone) otherwise
//
// No tabs, no DnD, no zone flipping, no stacked toggle, no overlay modes.
// The system decides what to show — the user doesn't pick.
// ═══════════════════════════════════════════════════════════════════════════

export function ClassicPanelSidebar() {
  const renderPanel = usePanelRenderer();

  // Secondary (detail) takes priority over primary (filters/tools). Resolve via
  // the registry-aware selector so this matches the classic mount-gate exactly: a
  // zone left open on a stale/unregistered id resolves to null => render nothing
  // (AgDR-LOCAL-0026). One source of truth for both mount and content.
  const activePanel = usePanelRegistryStore((s) => {
    const id = s.getRenderableActivePanel('secondary') ?? s.getRenderableActivePanel('primary');
    return id ? s.panels[id] : null;
  });

  const contextValue = useMemo(
    () => ({
      zone: activePanel?.zone ?? 'activity-panel',
      isMultiPanel: false,
      viewMode: 'tabs' as const,
      suppressModuleHeader: true,
    }),
    [activePanel?.zone],
  );

  if (!activePanel) return null;

  return (
    <div className="flex h-full flex-col surface-high">
      {/* Panel content — no header, toggle is in the module toolbar */}
      <UnifiedSidebarContext.Provider value={contextValue}>
        <div className="flex-1 overflow-hidden">{renderPanel(activePanel.id)}</div>
      </UnifiedSidebarContext.Provider>
    </div>
  );
}
