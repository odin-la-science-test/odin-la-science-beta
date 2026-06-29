import type { PanelZone, SidebarZoneState } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PANEL REGISTRY UTILS — Pure helper functions for zone stack operations
// ═══════════════════════════════════════════════════════════════════════════

export const ALL_ZONES: PanelZone[] = ['activity-panel', 'primary', 'secondary'];

export const DEFAULT_ZONES: Record<PanelZone, SidebarZoneState> = {
  'activity-panel': {
    stack: ['explorer'],
    activeTab: 'explorer',
    viewMode: 'tabs',
    isOpen: true,
  },
  primary: {
    stack: [],
    activeTab: null,
    viewMode: 'tabs',
    isOpen: false,
  },
  secondary: {
    stack: [],
    activeTab: null,
    viewMode: 'tabs',
    isOpen: false,
  },
};

/** Remove a panel from a zone's stack and return updated zone state */
export function removePanelFromZoneState(zs: SidebarZoneState, panelId: string): SidebarZoneState {
  const newStack = zs.stack.filter((id) => id !== panelId);
  const newActive = zs.activeTab === panelId ? (newStack[0] ?? null) : zs.activeTab;
  return {
    ...zs,
    stack: newStack,
    activeTab: newActive,
    isOpen: newStack.length > 0 ? zs.isOpen : false,
  };
}

/**
 * Remove a set of panel IDs from all zones except `skipZone`.
 * Returns the updated zones record (mutates nothing).
 */
export function cleanPanelsFromOtherZones(
  zones: Record<PanelZone, SidebarZoneState>,
  panelIds: Set<string>,
  skipZone: PanelZone,
): Record<PanelZone, SidebarZoneState> {
  const newZones = { ...zones };
  for (const z of ALL_ZONES) {
    if (z === skipZone) continue;
    const otherZs = newZones[z];
    const hasAny = otherZs.stack.some((id) => panelIds.has(id));
    if (hasAny) {
      const cleaned = otherZs.stack.filter((id) => !panelIds.has(id));
      newZones[z] = {
        ...otherZs,
        stack: cleaned,
        activeTab: panelIds.has(otherZs.activeTab ?? '') ? (cleaned[0] ?? null) : otherZs.activeTab,
        isOpen: cleaned.length > 0 ? otherZs.isOpen : false,
      };
    }
  }
  return newZones;
}
