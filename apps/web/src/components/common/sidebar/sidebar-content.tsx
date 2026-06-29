import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { DragEndEvent } from '@dnd-kit/core';
import { AnimatePresence, motion } from 'motion/react';

import {
  type DragMeta,
  isDragMeta,
  useDndZoneHandler,
} from '@/components/common/shell-dnd-context';
import { useDensity } from '@/hooks';
import { cn, isRecord } from '@/lib/utils';
import {
  type PanelRegistration,
  type PanelZone,
  usePanelRegistryStore,
} from '@/stores/panel-registry-store';
import { useSidebarModeStore } from '@/stores/sidebar-mode-store';

import { UnifiedSidebarContext } from './sidebar-context';
import { SidebarDropZone } from './sidebar-drop-zone';
import { SidebarHeader } from './sidebar-header';
import { SidebarStacked } from './sidebar-stacked';
import { SidebarTabBar } from './sidebar-tab-bar';
import type { UnifiedSidebarContentProps } from './types';
import { asPanelZone } from './utils';

const ACTIVITY_PANEL_ZONE = 'activity-panel';

type SidebarMode = 'overlay' | 'pinned' | 'dock';

function resolveCurrentMode(
  zone: string,
  activityMode: SidebarMode,
  primaryMode: SidebarMode,
  secondaryMode: SidebarMode,
): SidebarMode {
  if (zone === ACTIVITY_PANEL_ZONE) return activityMode;
  if (zone === 'primary') return primaryMode;
  if (zone === 'secondary') return secondaryMode;
  return 'dock';
}

function resolveToggleMode(
  zone: string,
  toggleActivityMode: () => void,
  togglePrimaryMode: () => void,
  toggleSecondaryMode: () => void,
): (() => void) | null {
  if (zone === ACTIVITY_PANEL_ZONE) return toggleActivityMode;
  if (zone === 'primary') return togglePrimaryMode;
  if (zone === 'secondary') return toggleSecondaryMode;
  return null;
}

function resolveIsLeft(
  zone: string,
  primarySide: 'left' | 'right',
  secondarySide: 'left' | 'right',
): boolean {
  if (zone === ACTIVITY_PANEL_ZONE) return true;
  if (zone === 'primary') return primarySide === 'left';
  return secondarySide === 'left';
}

function resolveHeaderTitle(
  zone: string,
  isActivity: boolean,
  isMultiPanel: boolean,
  firstPanelLabel: string | undefined,
  t: (key: string) => string,
): string {
  if (isActivity) {
    return isMultiPanel ? t('workspace.panels') : (firstPanelLabel ?? '');
  }
  if (zone === 'primary') return t('workspace.primarySidebar');
  if (zone === 'secondary') return t('workspace.secondarySidebar');
  return t('workspace.panels');
}

/** Drop on a sidebar-zone target: move the dragged panel to that zone. */
function handleSidebarZoneDrop(
  meta: DragMeta,
  overData: Record<string, unknown>,
  movePanelCrossZone: (sourceZone: string, panelId: string, targetZone: PanelZone) => void,
) {
  const targetZone = asPanelZone(overData.zone);
  if (targetZone && targetZone !== meta.source && meta.source) {
    movePanelCrossZone(meta.source, meta.id, targetZone);
  }
}

/** Drop on a sidebar-panel target: reorder within the zone, or move across zones. */
function handlePanelReorderOrMove(
  meta: DragMeta,
  overData: Record<string, unknown>,
  zone: PanelZone,
  reorderInZone: (zone: PanelZone, fromIndex: number, toIndex: number) => void,
  movePanelCrossZone: (sourceZone: string, panelId: string, targetZone: PanelZone) => void,
) {
  const overSource = typeof overData.source === 'string' ? overData.source : undefined;
  const overPanelId = typeof overData.id === 'string' ? overData.id : undefined;
  if (overPanelId === undefined) return;

  // Within-zone reorder
  if (meta.source === overSource && meta.source === zone) {
    const currentStack = usePanelRegistryStore.getState().zones[zone]?.stack ?? [];
    const oldIndex = currentStack.indexOf(meta.id);
    const newIndex = currentStack.indexOf(overPanelId);
    if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
      reorderInZone(zone, oldIndex, newIndex);
    }
    return;
  }

  // Cross-zone move (dropped on a panel in another zone)
  const overTargetZone = asPanelZone(overSource);
  if (meta.source !== overSource && meta.source && overTargetZone) {
    movePanelCrossZone(meta.source, meta.id, overTargetZone);
  }
}

/**
 * Content-only sidebar component — no outer wrapping container.
 * Used inside a ResizablePanel by AppShell.
 *
 * Renders module-level panels from the panel-registry-store for the given zone.
 * Supports tabs mode and stacked mode.
 * NO "+" button — panels are managed by modules programmatically.
 */
export function UnifiedSidebarContent({
  zone,
  renderPanel,
  variant = 'sidebar',
  className,
}: Readonly<UnifiedSidebarContentProps>) {
  const { t } = useTranslation();
  const d = useDensity();

  // Read zone state
  const zoneState = usePanelRegistryStore(
    (s) =>
      s.zones[zone] ?? { stack: [], activeTab: null, viewMode: 'tabs' as const, isOpen: false },
  );
  const allPanels = usePanelRegistryStore((s) => s.panels);
  const removeFromZone = usePanelRegistryStore((s) => s.removeFromZone);
  const setActiveTab = usePanelRegistryStore((s) => s.setActiveTab);
  const toggleViewMode = usePanelRegistryStore((s) => s.toggleViewMode);
  const closeZone = usePanelRegistryStore((s) => s.closeZone);
  const addToZone = usePanelRegistryStore((s) => s.addToZone);
  const reorderInZone = usePanelRegistryStore((s) => s.reorderInZone);

  // Overlay/dock mode
  const activityMode = useSidebarModeStore((s) => s.activityMode);
  const primaryMode = useSidebarModeStore((s) => s.primaryMode);
  const secondaryMode = useSidebarModeStore((s) => s.secondaryMode);
  const toggleActivityMode = useSidebarModeStore((s) => s.toggleActivityMode);
  const togglePrimaryMode = useSidebarModeStore((s) => s.togglePrimaryMode);
  const toggleSecondaryMode = useSidebarModeStore((s) => s.toggleSecondaryMode);
  const currentMode = resolveCurrentMode(zone, activityMode, primaryMode, secondaryMode);
  const isOverlay = currentMode === 'overlay';
  const isPinned = currentMode === 'pinned';
  const toggleMode = resolveToggleMode(
    zone,
    toggleActivityMode,
    togglePrimaryMode,
    toggleSecondaryMode,
  );

  // Side switching
  const primarySide = useSidebarModeStore((s) => s.primarySide);
  const secondarySide = useSidebarModeStore((s) => s.secondarySide);
  const setPrimarySide = useSidebarModeStore((s) => s.setPrimarySide);
  const setSecondarySide = useSidebarModeStore((s) => s.setSecondarySide);

  const { stack, activeTab, viewMode, isOpen } = zoneState;

  const isActivity = variant === 'activity';
  const isLeft = resolveIsLeft(zone, primarySide, secondarySide);

  // Resolve panel registrations
  const stackPanels = useMemo(
    () => stack.map((id) => allPanels[id]).filter((p): p is PanelRegistration => Boolean(p)),
    [stack, allPanels],
  );

  // Available panels to add (activity-panel only)
  const availablePanels = useMemo(() => {
    if (!isActivity) return [];
    return Object.values(allPanels).filter(
      (p): p is PanelRegistration =>
        Boolean(p) && p.zone === ACTIVITY_PANEL_ZONE && !stack.includes(p.id),
    );
  }, [isActivity, allPanels, stack]);

  const isMultiPanel = stackPanels.length > 1;
  const resolvedActiveTab =
    stackPanels.find((p) => p.id === activeTab)?.id ?? stackPanels[0]?.id ?? null;

  // Memoize context values to avoid unnecessary re-renders (S6481)
  const ctxTabsMulti = useMemo(
    () => ({ zone, isMultiPanel, viewMode: 'tabs' as const, suppressModuleHeader: true }),
    [zone, isMultiPanel],
  );
  const ctxTabsActivityMulti = useMemo(
    () => ({ zone, isMultiPanel: true, viewMode: 'tabs' as const, suppressModuleHeader: true }),
    [zone],
  );
  const ctxTabsSingle = useMemo(
    () => ({ zone, isMultiPanel: false, viewMode: 'tabs' as const, suppressModuleHeader: true }),
    [zone],
  );

  const headerTitle = resolveHeaderTitle(zone, isActivity, isMultiPanel, stackPanels[0]?.label, t);

  const handleTabClick = useCallback(
    (panelId: string) => {
      setActiveTab(zone, panelId);
    },
    [zone, setActiveTab],
  );

  const handleTabClose = useCallback(
    (panelId: string) => {
      removeFromZone(zone, panelId);
      // Close the zone if that was the last panel
      const remaining = usePanelRegistryStore.getState().zones[zone]?.stack ?? [];
      if (remaining.length === 0) {
        closeZone(zone);
      }
    },
    [zone, removeFromZone, closeZone],
  );

  // Flip sidebar side
  const handleFlipSide = useCallback(() => {
    if (zone === 'primary') {
      setPrimarySide(primarySide === 'left' ? 'right' : 'left');
    } else if (zone === 'secondary') {
      setSecondarySide(secondarySide === 'left' ? 'right' : 'left');
    }
  }, [zone, primarySide, secondarySide, setPrimarySide, setSecondarySide]);

  // Callback wrappers for header
  const handleToggleViewMode = useCallback(() => toggleViewMode(zone), [zone, toggleViewMode]);
  const handleCloseZone = useCallback(() => closeZone(zone), [zone, closeZone]);
  const handleAddToZone = useCallback(
    (panelId: string) => addToZone(ACTIVITY_PANEL_ZONE, panelId),
    [addToZone],
  );

  const movePanelCrossZone = useCallback(
    (sourceZone: string, panelId: string, targetZone: PanelZone) => {
      if (targetZone === ACTIVITY_PANEL_ZONE) return;
      const validSource = sourceZone === 'primary' || sourceZone === 'secondary';
      const validTarget = targetZone === 'primary' || targetZone === 'secondary';
      if (!validSource || !validTarget) return;
      usePanelRegistryStore.getState().movePanel(panelId, targetZone);
    },
    [],
  );

  // DnD handler: cross-zone moves + within-zone reorder
  const handleDndDrop = useCallback(
    (event: DragEndEvent) => {
      const meta = event.active.data.current;
      if (!isDragMeta(meta) || meta.type !== 'sidebar-panel') return;
      const over = event.over;
      if (!over) return;
      const overData = over.data.current;
      if (!isRecord(overData)) return;

      if (overData.type === 'sidebar-zone') {
        handleSidebarZoneDrop(meta, overData, movePanelCrossZone);
        return;
      }
      if (overData.type !== 'sidebar-panel') return;
      handlePanelReorderOrMove(meta, overData, zone, reorderInZone, movePanelCrossZone);
    },
    [zone, reorderInZone, movePanelCrossZone],
  );

  useDndZoneHandler(`sidebar-${zone}`, handleDndDrop);

  // Don't render if not open or no panels
  if (!isOpen || stackPanels.length === 0) return null;

  const buildPanelContent = (): React.ReactNode => {
    if (!isActivity) {
      if (isMultiPanel && viewMode === 'stacked') {
        return (
          <SidebarStacked
            zone={zone}
            panels={stackPanels}
            renderPanel={renderPanel}
            onPanelClose={handleTabClose}
            panelGroupId={`unified-sidebar-${zone}`}
          />
        );
      }
      return (
        <div className="flex flex-1 flex-col overflow-hidden">
          <SidebarTabBar
            panels={stackPanels}
            activeTab={resolvedActiveTab}
            onTabClick={handleTabClick}
            onTabClose={handleTabClose}
            density={d.density}
            zone={zone}
            alwaysShowClose
          />
          <UnifiedSidebarContext.Provider value={ctxTabsMulti}>
            <div className="flex-1 overflow-hidden">
              {resolvedActiveTab && renderPanel(resolvedActiveTab)}
            </div>
          </UnifiedSidebarContext.Provider>
        </div>
      );
    }
    if (isMultiPanel) {
      if (viewMode === 'tabs') {
        return (
          <div className="flex flex-1 flex-col overflow-hidden">
            <SidebarTabBar
              panels={stackPanels}
              activeTab={resolvedActiveTab}
              onTabClick={handleTabClick}
              onTabClose={handleTabClose}
              density={d.density}
              zone={zone}
            />
            <UnifiedSidebarContext.Provider value={ctxTabsActivityMulti}>
              <div className="flex-1 overflow-hidden">
                {resolvedActiveTab && renderPanel(resolvedActiveTab)}
              </div>
            </UnifiedSidebarContext.Provider>
          </div>
        );
      }
      return (
        <SidebarStacked
          zone={zone}
          panels={stackPanels}
          renderPanel={renderPanel}
          onPanelClose={handleTabClose}
          panelGroupId={`unified-sidebar-${zone}`}
        />
      );
    }
    return (
      <UnifiedSidebarContext.Provider value={ctxTabsSingle}>
        <AnimatePresence mode="wait">
          <motion.div
            key={stackPanels[0]?.id}
            initial={{ opacity: 0, x: isLeft ? -10 : 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isLeft ? 10 : -10 }}
            transition={{ duration: 0.15 }}
            className="flex flex-1 flex-col overflow-hidden"
          >
            {stackPanels[0] && renderPanel(stackPanels[0].id)}
          </motion.div>
        </AnimatePresence>
      </UnifiedSidebarContext.Provider>
    );
  };

  const panelContent = buildPanelContent();

  return (
    <SidebarDropZone zone={zone} className={className}>
      <div
        className={cn(
          'flex h-full flex-col',
          isActivity ? 'surface-low' : 'surface-high',
          isActivity && (isLeft ? 'border-r border-border/30' : 'border-l border-border/30'),
          !isActivity &&
            isOverlay &&
            (isLeft ? 'border-r border-border/30' : 'border-l border-border/30'),
        )}
      >
        <SidebarHeader
          zone={zone}
          isActivity={isActivity}
          isLeft={isLeft}
          isPinned={isPinned}
          isMultiPanel={isMultiPanel}
          headerTitle={headerTitle}
          density={d.density}
          viewMode={viewMode}
          currentMode={currentMode}
          availablePanels={availablePanels}
          stackLength={stack.length}
          toggleMode={toggleMode}
          toggleViewMode={handleToggleViewMode}
          closeZone={handleCloseZone}
          addToZone={handleAddToZone}
          flipSide={handleFlipSide}
        />

        {/* Panel content */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{panelContent}</div>
      </div>
    </SidebarDropZone>
  );
}
