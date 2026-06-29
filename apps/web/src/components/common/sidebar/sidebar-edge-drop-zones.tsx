import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { DragEndEvent } from '@dnd-kit/core';
import { useDroppable } from '@dnd-kit/core';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';

import {
  type DragMeta,
  isDragMeta,
  useDndZoneHandler,
  useShellDnd,
} from '@/components/common/shell-dnd-context';
import { cn, isRecord } from '@/lib/utils';
import { type PanelZone, usePanelRegistryStore } from '@/stores/panel-registry-store';
import { useSidebarModeStore } from '@/stores/sidebar-mode-store';

import { asPanelZone } from './utils';

// ─── Edge drop zones for sidebars ───────────────────────────────────────

/** Narrows an unknown edge identifier to a side, or `undefined` if it isn't one. */
function asSide(value: unknown): 'left' | 'right' | undefined {
  return value === 'left' || value === 'right' ? value : undefined;
}

/** Sidebar-zone drag: move the dragged zone to the target side. */
function applyZoneDrag(meta: DragMeta, targetSide: 'left' | 'right') {
  const sourceZone = asPanelZone(meta.source);
  const modeStore = useSidebarModeStore.getState();
  if (sourceZone === 'primary') modeStore.setPrimarySide(targetSide);
  else if (sourceZone === 'secondary') modeStore.setSecondarySide(targetSide);
}

/** Panel drag: move the panel to the explicit target zone and align that zone's side. */
function applyPanelDrag(
  meta: DragMeta,
  overData: Record<string, unknown>,
  targetSide: 'left' | 'right',
) {
  const targetZone = asPanelZone(overData.targetZone);
  if (!targetZone) return;

  const sourceZone = asPanelZone(meta.source);
  // The Activity Panel is a sealed zone: its panels are toggled from the Activity
  // Bar (a product app-switcher rail — AgDR-0224) and must not be docked into the
  // side bars. Mirrors the invariant in sidebar-content's movePanelCrossZone
  // (only Primary↔Secondary moves are allowed).
  if (sourceZone === 'activity-panel') return;

  const modeStore = useSidebarModeStore.getState();
  const panelStore = usePanelRegistryStore.getState();

  // Move panel to target zone if different
  if (targetZone !== sourceZone) {
    panelStore.movePanel(meta.id, targetZone);
  }
  // Ensure the target zone is on the correct side
  if (targetZone === 'primary' && modeStore.primarySide !== targetSide) {
    modeStore.setPrimarySide(targetSide);
  } else if (targetZone === 'secondary' && modeStore.secondarySide !== targetSide) {
    modeStore.setSecondarySide(targetSide);
  }
  panelStore.openZone(targetZone);
}

/**
 * Visual drop targets that appear on left/right screen edges during drag.
 *
 * Two modes depending on what's being dragged:
 * - **Panel drag**: each edge shows 2 stacked targets (Primary + Secondary)
 *   so the user chooses both target zone AND side.
 * - **Sidebar-zone drag**: each edge shows a simple directional target
 *   to move the sidebar to that side.
 */
export function SidebarEdgeDropZones() {
  const { activeDrag } = useShellDnd();
  const primarySide = useSidebarModeStore((s) => s.primarySide);
  const secondarySide = useSidebarModeStore((s) => s.secondarySide);

  const isZoneDrag = activeDrag?.type === 'sidebar-zone';
  const dragSource = asPanelZone(activeDrag?.source);
  // Activity-Panel panels are sealed to their zone (see applyPanelDrag): don't
  // offer the side-bar edge targets for them — only Primary/Secondary panels dock.
  const isPanelDrag = activeDrag?.type === 'sidebar-panel' && dragSource !== 'activity-panel';
  const isDragging = isZoneDrag || isPanelDrag;

  // ── Handler for all edge drops ──
  useDndZoneHandler(
    'sidebar-edge-drop',
    useCallback((event: DragEndEvent) => {
      const meta = event.active.data.current;
      if (!isDragMeta(meta) || (meta.type !== 'sidebar-panel' && meta.type !== 'sidebar-zone'))
        return;
      const over = event.over;
      if (!over) return;
      const overData = over.data.current;
      if (!isRecord(overData) || overData.type !== 'sidebar-edge-zone') return;

      const targetSide = asSide(overData.side);
      if (!targetSide) return;

      if (meta.type === 'sidebar-zone') {
        applyZoneDrag(meta, targetSide);
      } else {
        applyPanelDrag(meta, overData, targetSide);
      }
    }, []),
  );

  if (!isDragging) return null;

  // ── Sidebar-zone drag: only show the side it's NOT already on ──
  if (isZoneDrag) {
    let currentSide: 'left' | 'right' | null;
    if (dragSource === 'primary') currentSide = primarySide;
    else if (dragSource === 'secondary') currentSide = secondarySide;
    else currentSide = null;
    const targetSide = currentSide === 'left' ? 'right' : 'left';

    return <DirectionalEdgeTarget side={targetSide} />;
  }

  // ── Panel drag: only show zones the panel is NOT already in ──
  return (
    <>
      <SplitEdgeTarget side="left" dragSource={dragSource} />
      <SplitEdgeTarget side="right" dragSource={dragSource} />
    </>
  );
}

// ─── Directional edge target (sidebar-zone drags) ────────────────────────

function DirectionalEdgeTarget({ side }: Readonly<{ side: 'left' | 'right' }>) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({
    id: `sidebar-edge-${side}`,
    data: { type: 'sidebar-edge-zone', side } as const,
  });

  const Icon = side === 'left' ? PanelLeftOpen : PanelRightOpen;
  const label = side === 'left' ? t('workspace.moveToLeft') : t('workspace.moveToRight');

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'pointer-events-auto absolute top-0 bottom-0 z-[60] flex items-center transition-all duration-200',
        side === 'left' ? 'left-0' : 'right-0',
        isOver ? 'w-14' : 'w-10',
      )}
    >
      <div
        className={cn(
          'absolute inset-y-0 right-0 left-0 rounded-sm transition-all duration-200',
          isOver
            ? 'border border-primary/40 bg-primary/15'
            : 'border border-transparent bg-muted/30',
        )}
      />
      <div
        className={cn(
          'absolute inset-0 flex flex-col items-center justify-center gap-2 transition-all duration-200',
          isOver ? 'opacity-100' : 'opacity-60',
        )}
      >
        <Icon
          className={cn(
            'h-4 w-4 shrink-0 transition-colors',
            isOver ? 'text-primary' : 'text-muted-foreground/70',
          )}
        />
        <span
          className={cn(
            'text-[9px] font-medium tracking-widest uppercase transition-colors [writing-mode:vertical-lr]',
            isOver ? 'text-primary' : 'text-muted-foreground/50',
          )}
        >
          {label}
        </span>
      </div>
      <div
        className={cn(
          'absolute top-2 bottom-2 w-[3px] rounded-full transition-all duration-150',
          side === 'left' ? 'left-0' : 'right-0',
          isOver ? 'bg-primary opacity-100 shadow-[0_0_8px_hsl(var(--primary)/0.5)]' : 'opacity-0',
        )}
      />
    </div>
  );
}

// ─── Split edge target (panel drags — Primary + Secondary stacked) ───────

function SplitEdgeTarget({
  side,
  dragSource,
}: Readonly<{
  side: 'left' | 'right';
  dragSource: PanelZone | undefined;
}>) {
  const primarySide = useSidebarModeStore((s) => s.primarySide);
  const secondarySide = useSidebarModeStore((s) => s.secondarySide);

  // Only show zones the panel is NOT already in on this side
  const showPrimary = !(dragSource === 'primary' && primarySide === side);
  const showSecondary = !(dragSource === 'secondary' && secondarySide === side);
  const targets = [
    showPrimary && ('primary' as const),
    showSecondary && ('secondary' as const),
  ].filter((zone): zone is 'primary' | 'secondary' => zone !== false);

  if (targets.length === 0) return null;

  return (
    <div
      className={cn(
        'pointer-events-auto absolute top-0 bottom-0 z-[60] flex flex-col transition-all duration-200',
        side === 'left' ? 'left-0' : 'right-0',
        'w-12',
      )}
    >
      {targets.map((zone, i) => (
        <EdgeHalfTarget
          key={zone}
          side={side}
          targetZone={zone}
          isSingle={targets.length === 1}
          isTop={i === 0}
        />
      ))}
    </div>
  );
}

function EdgeHalfTarget({
  side,
  targetZone,
  isSingle,
  isTop,
}: Readonly<{
  side: 'left' | 'right';
  targetZone: 'primary' | 'secondary';
  /** Only one target visible — take full height */
  isSingle: boolean;
  isTop: boolean;
}>) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({
    id: `sidebar-edge-${side}-${targetZone}`,
    data: { type: 'sidebar-edge-zone', targetZone, side } as const,
  });

  const label =
    targetZone === 'primary'
      ? t('workspace.primarySidebar', 'Primary')
      : t('workspace.secondarySidebar', 'Secondary');

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'relative flex flex-1 items-center justify-center transition-all duration-200',
        !isSingle && (isTop ? 'pb-px' : 'pt-px'),
      )}
    >
      <div
        className={cn(
          'absolute inset-0 transition-all duration-200',
          isSingle && 'rounded-sm',
          !isSingle && isTop && 'rounded-t-sm',
          !isSingle && !isTop && 'rounded-b-sm',
          isOver
            ? 'border border-primary/40 bg-primary/15'
            : 'border border-transparent bg-muted/30',
        )}
      />
      <div
        className={cn(
          'relative flex flex-col items-center justify-center gap-1 transition-all duration-200',
          isOver ? 'opacity-100' : 'opacity-60',
        )}
      >
        <span
          className={cn(
            'text-[9px] font-medium tracking-widest uppercase transition-colors [writing-mode:vertical-lr]',
            isOver ? 'text-primary' : 'text-muted-foreground/50',
          )}
        >
          {label}
        </span>
      </div>
      {isOver && (
        <div
          className={cn(
            'absolute top-2 bottom-2 w-[3px] rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.5)]',
            side === 'left' ? 'left-0' : 'right-0',
          )}
        />
      )}
    </div>
  );
}
