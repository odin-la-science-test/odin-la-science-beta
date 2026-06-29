import { useTranslation } from 'react-i18next';
import { useDraggable } from '@dnd-kit/core';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Layers,
  PanelTop,
  Pin,
  Plus,
  Rows2,
} from 'lucide-react';

import type { DragMeta } from '@/components/common/shell-dnd-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import type { PanelRegistration, PanelZone } from '@/stores/panel-registry-store';

import { useOverlayDragControls } from './overlay-drag-context';

const ICON_BUTTON_HOVER_CLASS = 'text-muted-foreground/70 hover:bg-muted/40 hover:text-foreground';

function getNextModeLabel(t: (key: string) => string, currentMode: string): string {
  if (currentMode === 'dock') return t('settingsPage.sidebarModeOverlay');
  if (currentMode === 'overlay') return t('settingsPage.sidebarModePinned');
  return t('settingsPage.sidebarModeDock');
}

function ModeToggleIcon({
  currentMode,
  isPinned,
}: Readonly<{ currentMode: string; isPinned: boolean }>) {
  if (currentMode === 'dock') return <Layers className="h-3 w-3" />;
  if (currentMode === 'overlay') return <Pin className="h-3 w-3" />;
  if (isPinned) return <Pin className="h-3 w-3 text-primary" />;
  return null;
}

interface AddPanelButtonProps {
  availablePanels: PanelRegistration[];
  addToZone: (panelId: string) => void;
}

function AddPanelButton({ availablePanels, addToZone }: Readonly<AddPanelButtonProps>) {
  const { t } = useTranslation();
  const addLabel = t('workspace.addPanel');

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={addLabel}
              className={cn('rounded p-0.5 transition-colors', ICON_BUTTON_HOVER_CLASS)}
            >
              <Plus className="h-3 w-3" />
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">{addLabel}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" className="min-w-[140px]">
        {availablePanels.map((p) => (
          <DropdownMenuItem
            key={p.id}
            onClick={() => addToZone(p.id)}
            className="cursor-pointer text-xs whitespace-nowrap"
          >
            {p.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface FlipSideButtonProps {
  isLeft: boolean;
  flipSide: () => void;
}

function FlipSideButton({ isLeft, flipSide }: Readonly<FlipSideButtonProps>) {
  const { t } = useTranslation();
  const moveLabel = isLeft ? t('workspace.moveToRight') : t('workspace.moveToLeft');
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={flipSide}
          aria-label={moveLabel}
          className={cn('rounded p-0.5 transition-colors', ICON_BUTTON_HOVER_CLASS)}
        >
          <ArrowLeftRight className="h-3 w-3" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{moveLabel}</TooltipContent>
    </Tooltip>
  );
}

export interface SidebarHeaderProps {
  zone: PanelZone;
  isActivity: boolean;
  isLeft: boolean;
  isPinned: boolean;
  isMultiPanel: boolean;
  headerTitle: string;
  density: string;
  viewMode: 'tabs' | 'stacked';
  currentMode: string;
  /** Available panels to add (activity-panel only) */
  availablePanels: PanelRegistration[];
  stackLength: number;
  toggleMode: (() => void) | null;
  toggleViewMode: () => void;
  closeZone: () => void;
  addToZone: (panelId: string) => void;
  flipSide: () => void;
}

export function SidebarHeader({
  zone,
  isActivity,
  isLeft,
  isPinned,
  isMultiPanel,
  headerTitle,
  density,
  viewMode,
  currentMode,
  availablePanels,
  stackLength,
  toggleMode,
  toggleViewMode,
  closeZone,
  addToZone,
  flipSide,
}: Readonly<SidebarHeaderProps>) {
  const { t } = useTranslation();

  const viewModeLabel =
    viewMode === 'tabs' ? t('workspace.sidebarLayoutStacked') : t('workspace.sidebarLayoutTabs');

  // Free drag in pinned mode (motion)
  const overlayDrag = useOverlayDragControls();

  // Sidebar-zone draggable (primary/secondary, except in pinned mode)
  const {
    attributes: zoneDragAttrs,
    listeners: zoneDragListeners,
    setNodeRef: setZoneDragRef,
  } = useDraggable({
    id: `sidebar-zone-${zone}`,
    data: { type: 'sidebar-zone', id: zone, source: zone } satisfies DragMeta,
    disabled: isActivity || isPinned,
  });

  // The title is draggable either for zone-swap (dnd-kit) or free drag (pinned)
  const isDraggable = !isActivity || isPinned;
  const useZoneDrag = !isActivity && !isPinned;

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-between border-b border-border/30 px-2.5',
        density === 'compact' ? 'h-7' : 'h-9',
      )}
    >
      {/* Title — drag handle for zone-swap (primary/secondary) or free drag (pinned) */}
      <span
        ref={useZoneDrag ? setZoneDragRef : undefined}
        {...(useZoneDrag ? { ...zoneDragAttrs, ...zoneDragListeners } : {})}
        onPointerDown={isPinned ? (e) => overlayDrag?.start(e) : undefined}
        className={cn(
          'flex items-center gap-1 truncate text-[11px] font-medium tracking-wider text-muted-foreground/80 uppercase select-none',
          isDraggable && 'cursor-grab active:cursor-grabbing',
        )}
      >
        {isDraggable && <GripVertical className="h-3 w-3 shrink-0 text-muted-foreground/40" />}
        {headerTitle}
      </span>
      <div className="ml-1 flex shrink-0 items-center gap-px">
        {/* + button (activity only) */}
        {isActivity && availablePanels.length > 0 && stackLength < 2 && (
          <AddPanelButton availablePanels={availablePanels} addToZone={addToZone} />
        )}
        {/* Move to other side (primary/secondary only) */}
        {!isActivity && <FlipSideButton isLeft={isLeft} flipSide={flipSide} />}
        {/* Mode toggle: dock -> overlay -> pinned -> dock */}
        {toggleMode && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleMode}
                aria-label={getNextModeLabel(t, currentMode)}
                className={cn('rounded p-0.5 transition-colors', ICON_BUTTON_HOVER_CLASS)}
              >
                <ModeToggleIcon currentMode={currentMode} isPinned={isPinned} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{getNextModeLabel(t, currentMode)}</TooltipContent>
          </Tooltip>
        )}
        {/* View mode toggle (when multi-panel) */}
        {isMultiPanel && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleViewMode}
                aria-label={viewModeLabel}
                className={cn('rounded p-0.5 transition-colors', ICON_BUTTON_HOVER_CLASS)}
              >
                {viewMode === 'tabs' ? (
                  <Rows2 className="h-3 w-3" />
                ) : (
                  <PanelTop className="h-3 w-3" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{viewModeLabel}</TooltipContent>
          </Tooltip>
        )}
        {/* Hide button — closes the zone but preserves the stack so panels restore on reopen */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={closeZone}
              aria-label={t('workspace.hideSidebar')}
              className={cn('rounded p-0.5', ICON_BUTTON_HOVER_CLASS, 'transition-colors')}
            >
              {isLeft ? <ChevronLeft className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{t('workspace.hideSidebar')}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
