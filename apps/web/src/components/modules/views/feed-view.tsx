import { DataCard } from '@/components/modules/shared/data-card';
import { useDensity } from '@/hooks/use-density';
import { cn } from '@/lib/utils';

import { TableView } from './table-view';
import type { ViewRendererProps } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// FEED VIEW (AgDR-0207 §10 / AgDR-0224) — the SYSTEM aggregator-stream layout.
//
// A single-column, reverse-chronological vertical stream for surfaces that own
// no domain but aggregate others' events (notifications, activity/history). It
// reuses the per-module `cardConfig` rendering (DataCard) as full-width feed
// rows — distinct from the multi-column Cards grid. It is read-*model*, not
// read-*only*: items keep their own stream actions (mark-read / dismiss / …)
// via the same selection + action plumbing every view receives.
//
// Items arrive already sorted by the collection's sort (a feed surface declares
// a timestamp-desc default), so the renderer stays order-agnostic. Falls back to
// the table view when the surface declares no `cardConfig`.
// ═══════════════════════════════════════════════════════════════════════════

export function FeedView<T extends { id: number }>(props: Readonly<ViewRendererProps<T>>) {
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
  const d = useDensity();

  if (!cardConfig) return <TableView {...props} />;

  return (
    <div className={cn('mx-auto flex w-full max-w-3xl flex-col', d.cardGridGap)}>
      {data.map((item, index) => (
        <DataCard
          key={item.id}
          item={item}
          config={cardConfig}
          isSelected={selectedId === item.id}
          onSelect={onSelect}
          index={index}
          isSelectionMode={isSelectionMode}
          isChecked={selectedIds.has(item.id)}
          onToggleSelection={onToggleSelection}
          isSelectionDisabled={isMaxSelectionReached}
        />
      ))}
    </div>
  );
}
