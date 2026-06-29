import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';

import type { CardFieldConfig } from '../types';

// ─── Reusable Field Grid Component (DRY) ───

interface FieldGridProps<T> {
  readonly fields: CardFieldConfig<T>[];
  readonly item: T;
  readonly getValue: (key: string) => unknown;
  readonly columns?: number;
  readonly className?: string;
}

export function FieldGrid<T>({
  fields,
  item,
  getValue,
  columns = 3,
  className,
}: FieldGridProps<T>) {
  const visibleFields = fields.filter((field) => {
    const value = getValue(String(field.key));
    return value !== undefined && value !== null && value !== '';
  });

  if (visibleFields.length === 0) return null;

  // auto-fit + minmax so columns wrap naturally when the card is narrow (e.g. sidebar open).
  // Fixed grid-cols-3 overflows at ~77px per column when label text exceeds that width.
  const minColWidth = columns === 2 ? '110px' : '80px';

  return (
    <div
      className={cn('grid gap-2', className)}
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${minColWidth}, 1fr))` }}
    >
      {visibleFields.map((field) => {
        const value = getValue(String(field.key));
        const shortLabel = field.label ?? '';
        const fullLabel = field.fullLabel ?? shortLabel;
        const hasTooltip = fullLabel !== shortLabel;

        const rendered = field.render ? (
          field.render(value, item)
        ) : (
          <span className="text-sm font-medium text-foreground">{String(value)}</span>
        );

        return (
          <div key={String(field.key)} className="min-w-0 text-center">
            {/* Label with optional tooltip */}
            {shortLabel &&
              (hasTooltip ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="mb-1 block cursor-default truncate border-b border-dotted border-muted-foreground/40 text-xs tracking-wide text-muted-foreground uppercase transition-colors hover:border-primary/60">
                      {shortLabel}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top">{fullLabel}</TooltipContent>
                </Tooltip>
              ) : (
                <div className="mb-1 truncate text-xs tracking-wide text-muted-foreground uppercase">
                  {shortLabel}
                </div>
              ))}
            {/* Value */}
            <div className="flex justify-center">{rendered}</div>
          </div>
        );
      })}
    </div>
  );
}
