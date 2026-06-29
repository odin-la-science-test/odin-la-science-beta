import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DndContext,
  type DragEndEvent,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';

import { toDisplay } from '@/lib/to-display';

import { fieldValue, type ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// KANBAN VIEW (AgDR-LOCAL-0021 / AgDR-0207 catalogue). Generic board renderer:
// groups the headless collection items into columns keyed by the DISTINCT
// values of the mapped `status` field (first-seen order). No enum imports, no
// project-specific fields. Selection happens on card click. When no status
// field is mapped (or no item carries one), everything renders in a single
// column.
//
// When `props.onMove` is supplied the board becomes drag-and-droppable: each
// card is a `useDraggable` source, each column a `useDroppable` target, wrapped
// in a single `DndContext`. Dropping a card into a DIFFERENT column calls
// `onMove(item, targetColumnStatusValue)`. A `MouseSensor` activation distance
// keeps click-to-select working. When `onMove` is absent the read-only board is
// rendered with zero dnd overhead.
// ═══════════════════════════════════════════════════════════════════════════

/** Stable droppable id for the single-column fallback (null status key). */
const FALLBACK_COLUMN_ID = '__all__';

/** Title-case a raw status token (`IN_PROGRESS` → `In Progress`). */
function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Read a card's display title from the configured title field, id as fallback. */
function cardTitle<T extends { id: number }>(item: T, titleField?: string): string {
  const value = fieldValue(item, titleField);
  return value == null ? String(item.id) : toDisplay(value);
}

/** Read a card's optional muted subtitle from the configured subtitle field. */
function cardSubtitle<T extends { id: number }>(item: T, subtitleField?: string): string {
  return toDisplay(fieldValue(item, subtitleField));
}

/**
 * Build the ordered list of column keys (distinct status values, first-seen
 * order) plus a lookup of items per column. A sentinel `null` key collects the
 * single-column fallback (no status field, or items missing a status value).
 */
function groupByStatus<T extends { id: number }>(
  data: readonly T[],
  statusField?: string,
  columnSet?: string[],
): { keys: (string | null)[]; groups: Map<string | null, T[]> } {
  const groups = new Map<string | null, T[]>();
  const keys: (string | null)[] = [];

  // Seed the declared column set first so empty status columns still render.
  if (columnSet) {
    for (const status of columnSet) {
      groups.set(status, []);
      keys.push(status);
    }
  }

  for (const item of data) {
    const raw = statusField ? fieldValue(item, statusField) : undefined;
    const key = raw == null ? null : toDisplay(raw);
    if (!groups.has(key)) {
      groups.set(key, []);
      keys.push(key);
    }
    groups.get(key)!.push(item);
  }

  if (keys.length === 0) keys.push(null);
  return { keys, groups };
}

/** Map a droppable column id back to its status key (`null` for the fallback). */
function columnIdToKey(columnId: string): string | null {
  return columnId === FALLBACK_COLUMN_ID ? null : columnId;
}

// ─── Card ────────────────────────────────────────────────────────────────

interface KanbanCardProps<T extends { id: number }> {
  item: T;
  title: string;
  subtitle: string;
  isSelected: boolean;
  isDraggable: boolean;
  onSelect: (item: T) => void;
}

function KanbanCard<T extends { id: number }>({
  item,
  title,
  subtitle,
  isSelected,
  isDraggable,
  onSelect,
}: Readonly<KanbanCardProps<T>>) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item.id,
    disabled: !isDraggable,
  });

  const selectedClass = isSelected
    ? 'border-[var(--module-accent)] ring-1 ring-[var(--module-accent)]'
    : 'border-border/40';
  const dragClass = isDraggable ? 'cursor-grab active:cursor-grabbing' : '';
  const draggingClass = isDragging ? 'opacity-50 ring-1 ring-[var(--module-accent)]' : '';

  return (
    <button
      ref={isDraggable ? setNodeRef : undefined}
      type="button"
      onClick={() => onSelect(item)}
      aria-pressed={isSelected}
      className={`w-full rounded-lg border bg-card p-3 text-left shadow-sm transition-colors hover:bg-muted/50 ${selectedClass} ${dragClass} ${draggingClass}`}
      {...(isDraggable ? attributes : {})}
      {...(isDraggable ? listeners : {})}
    >
      <p className="mb-1 text-sm leading-tight font-medium">{title}</p>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
    </button>
  );
}

// ─── Column ──────────────────────────────────────────────────────────────

interface KanbanColumnProps<T extends { id: number }> {
  columnKey: string | null;
  label: string;
  cards: readonly T[];
  selectedId?: number;
  isDroppable: boolean;
  titleField?: string;
  subtitleField?: string;
  onSelect: (item: T) => void;
}

function KanbanColumn<T extends { id: number }>({
  columnKey,
  label,
  cards,
  selectedId,
  isDroppable,
  titleField,
  subtitleField,
  onSelect,
}: Readonly<KanbanColumnProps<T>>) {
  const columnId = columnKey ?? FALLBACK_COLUMN_ID;
  const { setNodeRef, isOver } = useDroppable({ id: columnId, disabled: !isDroppable });

  const overClass = isOver ? 'ring-2 ring-[var(--module-accent)] ring-inset' : '';

  return (
    <section
      ref={isDroppable ? setNodeRef : undefined}
      aria-label={label}
      className={`flex min-w-[240px] flex-1 flex-col rounded-lg border border-t-2 border-border/40 border-t-[var(--module-accent)] bg-muted/20 ${overClass}`}
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <span className="text-sm font-semibold">{label}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {cards.length}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3">
        {cards.map((item) => (
          <KanbanCard
            key={item.id}
            item={item}
            title={cardTitle(item, titleField)}
            subtitle={cardSubtitle(item, subtitleField)}
            isSelected={item.id === selectedId}
            isDraggable={isDroppable}
            onSelect={onSelect}
          />
        ))}
        {cards.length === 0 && (
          <div className="py-4 text-center text-xs text-muted-foreground">—</div>
        )}
      </div>
    </section>
  );
}

// ─── View ──────────────────────────────────────────────────────────────────

export function KanbanView<T extends { id: number }>(props: Readonly<ViewRendererProps<T>>) {
  const { t } = useTranslation();
  const { data, cardConfig, selectedId, onSelect, fields, onMove } = props;

  const statusField = fields?.status;
  const { keys, groups } = groupByStatus(data, statusField, fields?.statuses);
  const titleField = cardConfig?.titleField as string | undefined;
  const subtitleField = cardConfig?.subtitleField as string | undefined;
  const isDnd = Boolean(onMove);

  const mouseSensor = useSensor(MouseSensor, { activationConstraint: { distance: 6 } });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 200, tolerance: 5 },
  });
  const sensors = useSensors(mouseSensor, touchSensor);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || !onMove) return;

      const targetKey = columnIdToKey(String(over.id));
      // The status column is a real status string; the null fallback can't be a
      // move target (no status to assign).
      if (targetKey === null) return;

      const item = data.find((candidate) => candidate.id === active.id);
      if (!item) return;

      const sourceKey = statusField ? toDisplay(fieldValue(item, statusField)) : null;
      if (sourceKey === targetKey) return;

      onMove(item, targetKey);
    },
    [data, statusField, onMove],
  );

  const board = (
    <section className="flex min-h-0 flex-1 gap-4 overflow-x-auto p-4">
      {keys.map((key) => (
        <KanbanColumn
          key={key ?? FALLBACK_COLUMN_ID}
          columnKey={key}
          label={key === null ? t('common.none') : titleCase(key)}
          cards={groups.get(key) ?? []}
          selectedId={selectedId}
          isDroppable={isDnd}
          titleField={titleField}
          subtitleField={subtitleField}
          onSelect={onSelect}
        />
      ))}
    </section>
  );

  if (!isDnd) return board;

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      {board}
    </DndContext>
  );
}
