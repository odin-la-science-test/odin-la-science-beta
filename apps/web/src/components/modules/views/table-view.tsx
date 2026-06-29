import { DataTable } from '@/components/modules/shared/data-table';

import type { ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// TABLE VIEW (AgDR-0207 catalogue) — the default renderer.
// ═══════════════════════════════════════════════════════════════════════════

export function TableView<T extends { id: number }>({
  data,
  columns,
  sort,
  onSort,
  selectedId,
  onSelect,
  isSelectionMode,
  selectedIds,
  onToggleSelection,
  onSelectAll,
  onClearSelection,
  isMaxSelectionReached,
  fields,
  onPatch,
}: Readonly<ViewRendererProps<T>>) {
  return (
    <DataTable
      data={data}
      columns={columns}
      sort={sort}
      onSort={onSort}
      selectedId={selectedId}
      onSelect={onSelect}
      isSelectionMode={isSelectionMode}
      selectedIds={selectedIds}
      onToggleSelection={onToggleSelection}
      onSelectAll={onSelectAll}
      onClearSelection={onClearSelection}
      isMaxSelectionReached={isMaxSelectionReached}
      editable={fields?.editable}
      onPatch={onPatch}
    />
  );
}
