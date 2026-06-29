import { useDensity } from '@/hooks/use-density';
import { cn } from '@/lib/utils';

// ════════════════════════════════════════════════════════════════════════════
// DATA TABLE SKELETON — the DataTable loading placeholder (a header bar + five
// shimmer rows). Extracted from data-table.tsx so the engine file stays under
// the max-lines budget; purely presentational, density-aware.
// ════════════════════════════════════════════════════════════════════════════

const SKELETON_ROWS = ['sk-0', 'sk-1', 'sk-2', 'sk-3', 'sk-4'] as const;

export function DataTableSkeleton({ className }: Readonly<{ className?: string }>) {
  const d = useDensity();
  return (
    <div className={cn('overflow-hidden rounded-xl bg-card', className)}>
      <div className="animate-pulse">
        <div className={cn('border-b border-border bg-muted/30', d.tableHeaderPadding)}>
          <div className="h-4 w-1/3 rounded bg-muted/50" />
        </div>
        {SKELETON_ROWS.map((skKey) => (
          <div
            key={skKey}
            className={cn('border-b border-border/30 last:border-0', d.tableCellPadding)}
          >
            <div className="flex gap-4">
              <div className="h-4 flex-1 rounded bg-muted/30" />
              <div className="h-4 w-20 rounded bg-muted/30" />
              <div className="h-4 w-16 rounded bg-muted/30" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
