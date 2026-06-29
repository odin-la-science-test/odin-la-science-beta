import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove, horizontalListSortingStrategy, SortableContext } from '@dnd-kit/sortable';
import {
  AlignVerticalJustifyCenter,
  PanelBottomClose,
  PanelLeft,
  PanelRight,
  X,
} from 'lucide-react';

import {
  BarContextMenu,
  MenuItem,
  MenuSeparator,
  useBarContextMenuState,
} from '@/components/common/bar-context-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { useDensity } from '@/hooks';
import { cn } from '@/lib/utils';
import { type DynamicBottomTab, useBottomPanelStore } from '@/stores/bottom-panel-store';

import { ActivityLogPanel } from './activity-log-panel';
import { BUILTIN_TABS } from './constants';
import { DynamicTabDragOverlay } from './dynamic-tab-drag-overlay';
import { SortableDynamicTab } from './sortable-dynamic-tab';

interface BottomPanelContentProps {
  className?: string;
}

/**
 * Content-only version — no wrapping motion/size/resize container.
 * Used by AppShell with react-resizable-panels for sizing.
 */
export function BottomPanelContent({ className }: Readonly<BottomPanelContentProps>) {
  const { t } = useTranslation();
  const d = useDensity();
  const isCompact = d.density === 'compact';
  const {
    activeTab,
    setActiveTab,
    toggleVisible,
    dynamicTabs,
    hiddenTabs,
    toggleTabHidden,
    alignment,
    setAlignment,
    reorderDynamicTabs,
  } = useBottomPanelStore();
  const { menuPosition, handleContextMenu, closeMenu } = useBarContextMenuState();

  // Filter out hidden tabs
  const visibleBuiltinTabs = BUILTIN_TABS.filter(({ id }) => !hiddenTabs.has(id));
  const visibleDynamicTabs = dynamicTabs.filter((tab) => !hiddenTabs.has(tab.id));
  const dynamicTabIds = visibleDynamicTabs.map((t) => t.id);

  // DnD for dynamic tabs
  const [draggedDynamicTab, setDraggedDynamicTab] = useState<DynamicBottomTab | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const tab = visibleDynamicTabs.find((t) => t.id === event.active.id);
      if (tab) setDraggedDynamicTab(tab);
    },
    [visibleDynamicTabs],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDraggedDynamicTab(null);
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIndex = visibleDynamicTabs.findIndex((t) => t.id === active.id);
      const newIndex = visibleDynamicTabs.findIndex((t) => t.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        const reordered = arrayMove(visibleDynamicTabs, oldIndex, newIndex);
        reorderDynamicTabs(reordered.map((t) => t.id));
      }
    },
    [visibleDynamicTabs, reorderDynamicTabs],
  );

  // Keyboard alternative to drag-reorder (#307): Alt+Arrow moves the focused
  // dynamic tab by one position. Mirrors the drag arrayMove so both paths agree.
  const handleMoveDynamicTab = useCallback(
    (id: string, direction: -1 | 1) => {
      const oldIndex = visibleDynamicTabs.findIndex((t) => t.id === id);
      const newIndex = oldIndex + direction;
      if (oldIndex === -1 || newIndex < 0 || newIndex >= visibleDynamicTabs.length) return;
      const reordered = arrayMove(visibleDynamicTabs, oldIndex, newIndex);
      reorderDynamicTabs(reordered.map((t) => t.id));
    },
    [visibleDynamicTabs, reorderDynamicTabs],
  );

  return (
    <div
      className={cn(
        'flex h-full flex-col overflow-hidden border-t border-border/30 surface-high',
        className,
      )}
    >
      {/* Tab bar */}
      <div
        role="tablist"
        aria-label={t('common.panels')}
        tabIndex={0}
        className="flex shrink-0 items-center gap-0 border-b border-border/40 px-2"
        onContextMenu={handleContextMenu}
      >
        {/* Built-in tabs */}
        {visibleBuiltinTabs.map(({ id, icon: TabIcon, labelKey }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={cn(
                'flex items-center gap-1.5 px-3 text-xs font-medium transition-colors',
                isCompact ? 'py-1' : 'py-1.5',
                isActive
                  ? 'border-b-2 text-foreground'
                  : 'pb-[2px] text-muted-foreground hover:text-foreground',
              )}
              style={
                isActive
                  ? {
                      borderBottomColor:
                        'color-mix(in srgb, var(--color-foreground) 25%, transparent)',
                    }
                  : undefined
              }
            >
              <TabIcon className="h-3.5 w-3.5" />
              {t(labelKey)}
            </button>
          );
        })}

        {/* Dynamic module tabs — sortable */}
        {visibleDynamicTabs.length > 0 && (
          <>
            <div className="mx-1 h-4 w-px shrink-0 bg-border/40" />
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={dynamicTabIds} strategy={horizontalListSortingStrategy}>
                <div className="flex items-center gap-0">
                  {visibleDynamicTabs.map((tab) => (
                    <SortableDynamicTab
                      key={tab.id}
                      tab={tab}
                      isActive={activeTab === tab.id}
                      isCompact={isCompact}
                      onClick={() => setActiveTab(tab.id)}
                      onMove={(direction) => handleMoveDynamicTab(tab.id, direction)}
                    />
                  ))}
                </div>
              </SortableContext>
              <DragOverlay dropAnimation={{ duration: 150, easing: 'ease-out' }}>
                {draggedDynamicTab ? <DynamicTabDragOverlay tab={draggedDynamicTab} /> : null}
              </DragOverlay>
            </DndContext>
          </>
        )}

        <div className="flex-1" />

        {/* Alignment toggles */}
        <div className="mr-1 flex items-center gap-0.5">
          {[
            {
              value: 'center' as const,
              title: t('bottomPanel.alignCenter'),
              icon: <PanelBottomClose className="h-3.5 w-3.5" />,
            },
            {
              value: 'left' as const,
              title: t('bottomPanel.alignLeft'),
              icon: <PanelLeft className="h-3.5 w-3.5" />,
            },
            {
              value: 'right' as const,
              title: t('bottomPanel.alignRight'),
              icon: <PanelRight className="h-3.5 w-3.5" />,
            },
            {
              value: 'justify' as const,
              title: t('bottomPanel.alignJustify'),
              icon: <AlignVerticalJustifyCenter className="h-3.5 w-3.5" />,
            },
          ].map((opt) => (
            <Tooltip key={opt.value}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setAlignment(opt.value)}
                  aria-label={opt.title}
                  aria-pressed={alignment === opt.value}
                  className={cn(
                    'rounded-sm p-1 transition-colors',
                    alignment === opt.value
                      ? 'bg-muted/50 text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {opt.icon}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">{opt.title}</TooltipContent>
            </Tooltip>
          ))}
        </div>

        {/* Close */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={toggleVisible}
              aria-label={t('bottomPanel.close')}
              className="p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">{t('bottomPanel.close')}</TooltipContent>
        </Tooltip>
      </div>

      {/* Panel content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'activity' && <ActivityLogPanel />}
        {/* Render dynamic tab content */}
        {dynamicTabs.map((tab) => (
          <div key={tab.id} className={cn('h-full', activeTab === tab.id ? 'block' : 'hidden')}>
            <tab.component />
          </div>
        ))}
      </div>

      {/* Context menu — toggle own tabs */}
      {menuPosition && (
        <BarContextMenu position={menuPosition} onClose={closeMenu} estimatedHeight={120}>
          {BUILTIN_TABS.map(({ id, labelKey }) => (
            <MenuItem
              key={id}
              label={t(labelKey)}
              onClick={() => {
                toggleTabHidden(id);
                closeMenu();
              }}
              checked={!hiddenTabs.has(id)}
            />
          ))}
          {dynamicTabs.map((tab) => (
            <MenuItem
              key={tab.id}
              label={t(tab.labelKey)}
              onClick={() => {
                toggleTabHidden(tab.id);
                closeMenu();
              }}
              checked={!hiddenTabs.has(tab.id)}
            />
          ))}
          <MenuSeparator />
          <MenuItem
            label={t('bottomPanel.hide')}
            onClick={() => {
              toggleVisible();
              closeMenu();
            }}
          />
        </BarContextMenu>
      )}
    </div>
  );
}
