import { Check, Minus } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { toDisplay } from '@/lib/to-display';
import { cn } from '@/lib/utils';

import { areValuesEqual, formatValue, getValue } from './comparison-panel-utils';
import type { ComparisonConfig, ComparisonField } from './comparison-types';

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON PANEL - Row components (Desktop & Mobile)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Types ───
interface ComparisonRowProps<T> {
  field: ComparisonField<T>;
  items: T[];
  isHighlighted: boolean;
}

// ─── Comparison Row - Desktop (side by side) ───
export function ComparisonRowDesktop<T extends { id: string | number }>({
  field,
  items,
  isHighlighted,
}: Readonly<ComparisonRowProps<T>>) {
  const values = items.map((item) => getValue(item, String(field.key)));
  const allEqual = areValuesEqual(values);

  return (
    <div
      className={cn(
        'hidden gap-2 rounded-lg px-3 py-2 transition-colors md:grid',
        isHighlighted && !allEqual && 'bg-amber-500/10',
        isHighlighted && allEqual && 'bg-emerald-500/10',
      )}
      style={{ gridTemplateColumns: `140px repeat(${items.length}, 1fr)` }}
    >
      {/* Label */}
      <div className="flex items-center gap-2">
        <span className="truncate text-sm text-muted-foreground">{field.label}</span>
        {!allEqual && <Minus className="h-3 w-3 shrink-0 text-amber-500" />}
        {allEqual && values[0] !== null && values[0] !== undefined && (
          <Check className="h-3 w-3 shrink-0 text-emerald-500" />
        )}
      </div>

      {/* Values */}
      {items.map((item) => {
        const value = getValue(item, String(field.key));
        const rendered = field.render ? field.render(value, item) : formatValue(value);

        return (
          <div key={item.id} className="min-w-0 text-center">
            {rendered}
          </div>
        );
      })}
    </div>
  );
}

// ─── Comparison Row - Mobile (stacked) ───
export function ComparisonRowMobile<T extends { id: string | number }>({
  field,
  items,
  isHighlighted,
  config,
}: ComparisonRowProps<T> & { config: ComparisonConfig<T> }) {
  const values = items.map((item) => getValue(item, String(field.key)));
  const allEqual = areValuesEqual(values);

  return (
    <div
      className={cn(
        'rounded-lg p-3 transition-colors md:hidden',
        isHighlighted && !allEqual && 'bg-amber-500/10',
        isHighlighted && allEqual && 'bg-emerald-500/10',
      )}
    >
      {/* Field Label */}
      <div className="mb-2 flex items-center gap-2 border-b border-border/30 pb-2">
        <span className="text-sm font-medium text-foreground">{field.label}</span>
        {!allEqual && <Minus className="h-3 w-3 shrink-0 text-amber-500" />}
        {allEqual && values[0] !== null && values[0] !== undefined && (
          <Check className="h-3 w-3 shrink-0 text-emerald-500" />
        )}
      </div>

      {/* Values stacked vertically with item names */}
      <div className="space-y-2">
        {items.map((item) => {
          const value = getValue(item, String(field.key));
          const rendered = field.render ? field.render(value, item) : formatValue(value);
          const itemTitle = toDisplay(getValue(item, String(config.titleField)));

          return (
            <div key={item.id} className="flex items-center justify-between gap-3">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="max-w-[40%] truncate text-xs text-muted-foreground italic">
                    {itemTitle}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top">{itemTitle}</TooltipContent>
              </Tooltip>
              <div className="flex-1 text-right">{rendered}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
