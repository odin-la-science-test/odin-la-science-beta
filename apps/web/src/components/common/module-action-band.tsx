import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores';

import { BarContextMenu, MenuItem, useBarContextMenuState } from './bar-context-menu';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE ACTION BAND — canonical per-module bar (AgDR-LOCAL-0024) hosting the
// module's contextual tools: search, actions, filters. (Was `ToolbarRow`.)
//
// Right-click toggles: breadcrumbs visibility (in NavigationBar).
// Breadcrumbs themselves live in NavigationBar, not here.
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleActionBandProps {
  children: ReactNode;
  className?: string;
}

export function ModuleActionBand({ children, className }: Readonly<ModuleActionBandProps>) {
  const { t } = useTranslation();
  const { showBreadcrumbs, toggleBreadcrumbs } = useWorkspaceStore();
  const { menuPosition, handleContextMenu, closeMenu } = useBarContextMenuState();

  return (
    <div
      role="toolbar"
      className={cn(
        'relative z-30 flex min-h-8 shrink-0 items-center gap-2 surface-high px-4 py-1.5',
        className,
      )}
      onContextMenu={handleContextMenu}
    >
      {children}

      {menuPosition && (
        <BarContextMenu position={menuPosition} onClose={closeMenu} estimatedHeight={80}>
          <MenuItem
            label={t('contextMenu.breadcrumbs')}
            onClick={() => {
              toggleBreadcrumbs();
              closeMenu();
            }}
            checked={showBreadcrumbs}
          />
        </BarContextMenu>
      )}
    </div>
  );
}
