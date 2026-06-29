import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { GripVertical } from 'lucide-react';

import { type DragMeta, useDndOverlay } from '@/components/common/shell-dnd-context';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

/**
 * Hook to register the drag overlay renderer for sidebar-panel and sidebar-zone items.
 * Call this once in AppShell so the overlay is always available,
 * even when sidebars aren't mounted yet.
 */
export function useSidebarDndOverlay() {
  const { t } = useTranslation();

  useDndOverlay(
    'sidebar-panel',
    useCallback((drag: DragMeta) => {
      const panel = usePanelRegistryStore.getState().panels[drag.id];
      return (
        <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-xl">
          <GripVertical className="h-3 w-3 text-muted-foreground/60" />
          {panel?.label ?? drag.id}
        </div>
      );
    }, []),
  );

  useDndOverlay(
    'sidebar-zone',
    useCallback(
      (drag: DragMeta) => {
        return (
          <div className="flex items-center gap-2 rounded-md border border-primary/40 bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-xl">
            <GripVertical className="h-3 w-3 text-muted-foreground/60" />
            {drag.id === 'primary'
              ? t('workspace.primarySidebar')
              : t('workspace.secondarySidebar')}
          </div>
        );
      },
      [t],
    ),
  );
}
