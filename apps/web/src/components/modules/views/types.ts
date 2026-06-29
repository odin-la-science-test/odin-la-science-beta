import type { ComponentType } from 'react';

import type { CardConfig, ColumnDef, SortConfig } from '@/components/modules/types';
import type { EditableFieldMap } from '@/lib/module-registry/types';

// ═══════════════════════════════════════════════════════════════════════════
// VIEW REGISTRY TYPES (AgDR-LOCAL-0021)
// A view renderer turns the headless collection data (the already filtered /
// sorted / paginated items + config) into one of the 6-view catalogue
// (AgDR-0207) renderings. The registry (index.ts) is open/closed: a new view is
// a new registered renderer, never an edit to the dispatcher.
// ═══════════════════════════════════════════════════════════════════════════

/** Field mappings a rich view needs, derived from the `collection` capability. */
export interface ViewFieldMap {
  /** Kanban — the status field to group columns by (a CWA enum per AgDR-0204). */
  status?: string;
  /** Kanban — the full ordered column set (so empty status columns still show). */
  statuses?: string[];
  /** Calendar — the date field to place items on. */
  date?: string;
  /** Timeline / Gantt — the range start field. */
  start?: string;
  /** Timeline / Gantt — the range end field. */
  end?: string;
  /**
   * Graph (AgDR-0232 / AgDR-LOCAL-0037) — the canonical AgDR-0231 entity slug of
   * the collection's items (e.g. `notebook-entry`, `phylogeny-node`). The graph
   * view keys its EntityLink edges + per-user CanvasLayout positions on
   * `(entityType, id)`; without it the view can only match edges by raw id. Wired
   * in Phase 3 from the module's `collection.graph.entityType`.
   */
  entityType?: string;
  /**
   * Graph — the item field to render as a node's label (e.g. `name`, `title`).
   * Falls back to the `id` when absent.
   */
  labelField?: string;
  /**
   * Graph — the collection's persistence key (the same key the view toggle uses).
   * Scopes the per-user CanvasLayout positions so two collections never share a
   * canvas. Threaded from the layout (the renderer is not otherwise given it).
   */
  canvasKey?: string;
  /**
   * In-view editing (AgDR-LOCAL-0021 §3, applies AgDR-0202) — per-field editability
   * descriptors, flattened from `collection.editable.fields`. A view renders an
   * inline editor for a column whose key is present here (gated by the descriptor's
   * `readOnly?(item)`), writing through `onPatch`.
   */
  editable?: EditableFieldMap;
}

export interface ViewRendererProps<T extends { id: number }> {
  /**
   * The items to render. Paginated page for table/cards; the full sorted set for
   * the rich views (kanban/gantt/timeline/calendar), which paginate by their own
   * grouping (columns / time window) rather than a page.
   */
  data: T[];
  /** Table columns (table view). */
  columns: ColumnDef<T>[];
  /** Card config (cards view) — when absent, cards is not applicable. */
  cardConfig?: CardConfig<T>;
  sort: SortConfig;
  onSort: (sort: SortConfig) => void;
  selectedId?: number;
  onSelect: (item: T) => void;
  isSelectionMode: boolean;
  selectedIds: Set<string | number>;
  onToggleSelection: (item: T) => void;
  /** Select every row passed (page-level select-all in the table header — AgDR-LOCAL-0025). */
  onSelectAll?: (items: T[]) => void;
  /** Clear the whole selection (header checkbox uncheck). */
  onClearSelection?: () => void;
  isMaxSelectionReached: boolean;
  /** Field mappings (AgDR-LOCAL-0021) for the rich views that need them. */
  fields?: ViewFieldMap;
  /**
   * Optional mutation handler (AgDR-LOCAL-0021). When supplied, the Kanban view
   * makes cards drag-and-droppable between status columns and calls this on drop
   * (`newStatus` = the target column's status value). Absent → the view is
   * read-only. The headless-component pattern: the view owns the interaction, the
   * module owns the mutation.
   */
  onMove?: (item: T, newStatus: string) => void;
  /**
   * Optional generic field-patch handler (AgDR-LOCAL-0021 §3, applies AgDR-0202).
   * When supplied, the view's editable cells + drag-as-edit gestures call this with
   * the changed field(s): `onPatch(item, { [field]: value })`. Backed by the
   * module's update mutation with optimistic rollback. Absent → the view is
   * read-only. `onMove` is the Kanban-specific alias of
   * `onPatch(item, { [statusField]: newStatus })`.
   */
  onPatch?: (item: T, fields: Partial<T>) => void;
}

/** Read a mapped field off an item without widening the generic to `any`. */
export function fieldValue<T extends { id: number }>(item: T, key?: string): unknown {
  return key ? (item as Record<string, unknown>)[key] : undefined;
}

export type ViewRenderer<T extends { id: number } = { id: number }> = ComponentType<
  ViewRendererProps<T>
>;
