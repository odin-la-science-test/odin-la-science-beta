import { useDensity } from '@/hooks/use-density';
import { cn } from '@/lib/utils';

import type { CardConfig } from '../types';
import { CollectionEmpty } from './collection-empty';
import { CardSkeleton, DataCard } from './data-card';

// ═══════════════════════════════════════════════════════════════════════════
// DATA CARD GRID - Card-based view for data display
// ═══════════════════════════════════════════════════════════════════════════

interface DataCardGridProps<T extends { id: string | number }> {
  data: T[];
  config: CardConfig<T>;
  selectedId?: string | number | null;
  onSelect?: (row: T) => void;
  isSelectionMode?: boolean;
  selectedIds?: Set<string | number>;
  onToggleSelection?: (item: T) => void;
  isMaxSelectionReached?: boolean;
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export function DataCardGrid<T extends { id: string | number }>({
  data,
  config,
  selectedId,
  onSelect,
  isSelectionMode = false,
  selectedIds = new Set(),
  onToggleSelection,
  isMaxSelectionReached = false,
  isLoading = false,
  emptyMessage,
  className,
}: Readonly<DataCardGridProps<T>>) {
  const d = useDensity();

  // Container queries react to parent width (not viewport) — cards stay readable
  // when the detail/annotation panel is open. @sm=384px → 2 cols, @lg=512px → 3 cols.
  const gridCols = 'grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3';

  if (isLoading) {
    return (
      <div className={cn('@container', className)}>
        <div className={cn(gridCols, d.cardGridGap)}>
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return <CollectionEmpty message={emptyMessage} className={className} bordered />;
  }

  return (
    <div className={cn('@container', className)}>
      <div className={cn(gridCols, d.cardGridGap)}>
        {data.map((item, index) => (
          <DataCard
            key={item.id}
            item={item}
            config={config}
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
    </div>
  );
}
