import { useCallback, useMemo } from 'react';
import { horizontalListSortingStrategy, SortableContext } from '@dnd-kit/sortable';

import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { SortableTab } from './sortable-tab';
import type { SidebarTabBarProps } from './types';

export function SidebarTabBar({
  panels,
  activeTab,
  onTabClick,
  onTabClose,
  density,
  zone,
  alwaysShowClose,
}: Readonly<SidebarTabBarProps>) {
  const sortableIds = useMemo(
    () => panels.map((p) => `sidebar-tab-${zone}-${p.id}`),
    [panels, zone],
  );

  // Keyboard reorder (#307): Alt+Arrow swaps a panel tab with its zone neighbour.
  // `panels` is already the zone order, so its index IS the zone index.
  const reorderInZone = usePanelRegistryStore((s) => s.reorderInZone);
  const handleMove = useCallback(
    (panelId: string, direction: -1 | 1) => {
      const idx = panels.findIndex((p) => p.id === panelId);
      const target = idx + direction;
      if (idx === -1 || target < 0 || target >= panels.length) return;
      reorderInZone(zone, idx, target);
    },
    [panels, zone, reorderInZone],
  );

  return (
    <SortableContext items={sortableIds} strategy={horizontalListSortingStrategy}>
      <div role="tablist" className="flex shrink-0 border-b border-border/20 bg-muted/5">
        {panels.map((panel) => {
          const isActive = panel.id === activeTab;
          return (
            <SortableTab
              key={panel.id}
              panel={panel}
              zone={zone}
              isActive={isActive}
              density={density}
              onClick={() => onTabClick(panel.id)}
              onClose={() => onTabClose(panel.id)}
              onMove={(direction) => handleMove(panel.id, direction)}
              showClose={Boolean(alwaysShowClose) || panels.length > 1}
              multiTab={panels.length > 1}
            />
          );
        })}
      </div>
    </SortableContext>
  );
}
