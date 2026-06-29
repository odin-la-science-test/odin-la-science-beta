import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { isRecord } from '@/lib/utils';
import { type Tab, useTabsStore } from '@/stores';
import { useEditorGroupsStore } from '@/stores/editor-groups-store';

/** Reads a string field off an unknown record, or `undefined` if absent / non-string. */
function readStr(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' ? value : undefined;
}

/** Resolve the drop's target group from the over element's data (falls back to the source). */
function resolveTargetGroup(overData: unknown, sourceGroup: string): string {
  if (isRecord(overData) && overData.type === 'tab-bar-drop') {
    return readStr(overData, 'groupId') ?? 'main';
  }
  if (isRecord(overData) && overData.type === 'tab') {
    return readStr(overData, 'source') ?? 'main';
  }
  return sourceGroup;
}

/** Reorder two tabs in the global tabs store by id (no-op if either id is missing). */
function reorderTabsInPlace(
  activeId: string,
  overId: string,
  tabs: Tab[],
  reorderTabs: (fromIndex: number, toIndex: number) => void,
) {
  const globalOld = tabs.findIndex((t) => t.id === activeId);
  const globalNew = tabs.findIndex((t) => t.id === overId);
  if (globalOld !== -1 && globalNew !== -1) {
    reorderTabs(globalOld, globalNew);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TAB DND CONTEXT
//
// Shared DndContext that wraps ALL editor groups (main + split).
// This enables cross-group drag & drop — a tab dragged from the main
// tab bar can be dropped onto the split tab bar and vice versa.
//
// Individual TabBar instances only render SortableContext + useDroppable;
// they don't create their own DndContext.
// ═══════════════════════════════════════════════════════════════════════════

interface TabDndState {
  /** The tab currently being dragged, or null */
  draggedTab: Tab | null;
  /** The group ID being hovered during a drag */
  overGroupId: string | null;
}

const TabDndStateContext = createContext<TabDndState>({
  draggedTab: null,
  overGroupId: null,
});

/** Read drag state from any TabBar inside the provider */
export function useTabDndState() {
  return useContext(TabDndStateContext);
}

// ─── Drag overlay ───────────────────────────────────────────────────────

function TabDragOverlay({ tab }: Readonly<{ tab: Tab }>) {
  return (
    <div className="pointer-events-none flex items-center gap-2 rounded-md border border-border bg-popover px-3 py-1.5 text-xs text-foreground shadow-lg">
      <DynamicIcon name={tab.icon} className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="max-w-[120px] truncate font-medium">{tab.title}</span>
    </div>
  );
}

// ─── Provider ───────────────────────────────────────────────────────────

export function TabDndProvider({ children }: Readonly<{ children: ReactNode }>) {
  const tabs = useTabsStore((s) => s.tabs);
  const reorderTabs = useTabsStore((s) => s.reorderTabs);
  const moveTabToGroup = useEditorGroupsStore((s) => s.moveTabToGroup);
  const splitActive = useEditorGroupsStore((s) => s.splitActive);

  const [state, setState] = useState<TabDndState>({
    draggedTab: null,
    overGroupId: null,
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const tab = tabs.find((t) => t.id === event.active.id);
      if (tab) setState({ draggedTab: tab, overGroupId: null });
    },
    [tabs],
  );

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { over } = event;
    if (!over) {
      setState((prev) => ({ ...prev, overGroupId: null }));
      return;
    }
    // Check if hovering over a tab-bar drop zone
    const overData = over.data.current;
    if (!isRecord(overData)) return;
    if (overData.type === 'tab-bar-drop') {
      setState((prev) => ({ ...prev, overGroupId: readStr(overData, 'groupId') ?? null }));
    } else if (overData.type === 'tab') {
      // Hovering over a tab item — read its source group
      setState((prev) => ({ ...prev, overGroupId: readStr(overData, 'source') ?? null }));
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      const draggedTab = state.draggedTab;
      setState({ draggedTab: null, overGroupId: null });

      if (!over || !draggedTab) return;

      const activeId = String(active.id);
      const overId = String(over.id);

      // Determine source group from the active draggable's data
      const activeData = active.data.current;
      const sourceGroup =
        (isRecord(activeData) ? readStr(activeData, 'source') : undefined) ?? 'main';
      const targetGroup = resolveTargetGroup(over.data.current, sourceGroup);

      // Cross-group move
      if (sourceGroup !== targetGroup && splitActive) {
        moveTabToGroup(activeId, targetGroup);
        return;
      }

      // Same-group reorder — only in the main group / non-split (global tabs store)
      if (
        activeId !== overId &&
        sourceGroup === targetGroup &&
        (sourceGroup === 'main' || !splitActive)
      ) {
        reorderTabsInPlace(activeId, overId, tabs, reorderTabs);
      }
    },
    [state.draggedTab, tabs, splitActive, moveTabToGroup, reorderTabs],
  );

  const handleDragCancel = useCallback(() => {
    setState({ draggedTab: null, overGroupId: null });
  }, []);

  return (
    <TabDndStateContext.Provider value={state}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        {children}
        <DragOverlay dropAnimation={{ duration: 150, easing: 'ease-out' }}>
          {state.draggedTab ? <TabDragOverlay tab={state.draggedTab} /> : null}
        </DragOverlay>
      </DndContext>
    </TabDndStateContext.Provider>
  );
}
