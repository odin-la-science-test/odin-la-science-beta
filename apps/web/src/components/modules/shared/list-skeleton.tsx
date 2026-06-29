import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// LIST SKELETON — Loading placeholder for lists and grids
//
// Replaces hardcoded skeletons in each module with a shared component
// with configurable props.
//
// Usage :
//   <ListSkeleton layout="grid" count={6} itemHeight="h-36"
//     columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />
//   <ListSkeleton layout="list" count={4} itemHeight="h-24" />
// ═══════════════════════════════════════════════════════════════════════════

interface ListSkeletonProps {
  /** Layout: grid or vertical list */
  layout?: 'grid' | 'list';
  /** Number of skeleton items to display */
  count?: number;
  /** Tailwind class for item height (e.g. 'h-20', 'h-36') */
  itemHeight?: string;
  /** Tailwind classes for grid columns (e.g. 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3') */
  columns?: string;
  className?: string;
}

export function ListSkeleton({
  layout = 'list',
  count = 4,
  itemHeight = 'h-24',
  columns = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  className,
}: Readonly<ListSkeletonProps>) {
  const containerClass =
    layout === 'grid' ? cn('grid gap-3', columns, className) : cn('space-y-3', className);

  return (
    <div className={containerClass}>
      {Array.from({ length: count }, (_, i) => `skeleton-item-${i}`).map((key) => (
        <div key={key} className={cn(itemHeight, 'animate-pulse rounded-lg bg-muted/30')} />
      ))}
    </div>
  );
}
