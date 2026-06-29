import { Fragment, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';

import { UnifiedSidebarContext } from './sidebar-context';
import type { SidebarStackedProps } from './types';

export function SidebarStacked({
  zone,
  panels,
  renderPanel,
  onPanelClose,
  panelGroupId,
}: Readonly<SidebarStackedProps>) {
  const { t } = useTranslation();
  const defaultSize = Math.floor(100 / panels.length);

  // Memoize context value to avoid unnecessary re-renders (S6481)
  const contextValue = useMemo(
    () => ({ zone, isMultiPanel: true, viewMode: 'stacked' as const, suppressModuleHeader: true }),
    [zone],
  );

  return (
    <ResizablePanelGroup orientation="vertical" id={panelGroupId}>
      {panels.map((panel, index) => (
        <Fragment key={panel.id}>
          {index > 0 && <ResizableHandle />}
          <ResizablePanel
            id={`${panelGroupId}-${panel.id}`}
            defaultSize={String(defaultSize)}
            minSize="15"
          >
            <div className="flex h-full flex-col overflow-hidden">
              {/* Mini header — ultra-compact */}
              <div className="flex shrink-0 items-center justify-between border-b border-border/20 bg-muted/10 px-2.5 py-0.5">
                <span
                  className="truncate text-[9px] font-medium tracking-widest text-muted-foreground/70 uppercase"
                  style={panel.accentColor ? { color: panel.accentColor } : undefined}
                >
                  {panel.label}
                </span>
                <button
                  onClick={() => onPanelClose(panel.id)}
                  aria-label={t('common.close')}
                  className="ml-1 shrink-0 rounded p-0.5 text-muted-foreground/50 transition-colors hover:bg-muted/40 hover:text-foreground"
                >
                  <X className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              </div>
              {/* Panel content */}
              <UnifiedSidebarContext.Provider value={contextValue}>
                <div className="flex-1 overflow-hidden">{renderPanel(panel.id)}</div>
              </UnifiedSidebarContext.Provider>
            </div>
          </ResizablePanel>
        </Fragment>
      ))}
    </ResizablePanelGroup>
  );
}
