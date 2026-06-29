import { DataCardGrid } from '@/components/modules/shared/data-card-grid';

import { TableView } from './table-view';
import type { ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CARDS VIEW (AgDR-0207 catalogue). Requires a cardConfig; without one the
// cards rendering is not applicable, so it falls back to the table view — the
// exact behaviour of the dispatch this registry replaces.
// ═══════════════════════════════════════════════════════════════════════════

export function CardsView<T extends { id: number }>(props: Readonly<ViewRendererProps<T>>) {
  const {
    data,
    cardConfig,
    selectedId,
    onSelect,
    isSelectionMode,
    selectedIds,
    onToggleSelection,
    isMaxSelectionReached,
  } = props;

  if (!cardConfig) return <TableView {...props} />;

  return (
    <DataCardGrid
      data={data}
      config={cardConfig}
      selectedId={selectedId}
      onSelect={onSelect}
      isSelectionMode={isSelectionMode}
      selectedIds={selectedIds}
      onToggleSelection={onToggleSelection}
      isMaxSelectionReached={isMaxSelectionReached}
    />
  );
}
