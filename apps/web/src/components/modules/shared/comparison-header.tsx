import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { toDisplay } from '@/lib/to-display';

import { getValue } from './comparison-panel-utils';

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON PANEL - Header components (ItemHeader & MobileItemsSummary)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Item Header - Desktop ───
export interface ItemHeaderProps<T> {
  item: T;
  titleField: keyof T;
  subtitleField?: keyof T;
  onRemove?: () => void;
  showRemove: boolean;
}

export function ItemHeader<T extends { id: string | number }>({
  item,
  titleField,
  subtitleField,
  onRemove,
  showRemove,
}: Readonly<ItemHeaderProps<T>>) {
  const { t } = useTranslation();
  const title = toDisplay(getValue(item, String(titleField)));
  const subtitle = subtitleField ? toDisplay(getValue(item, String(subtitleField))) : undefined;

  return (
    <div className="flex min-w-0 flex-col items-center gap-1 rounded-lg bg-muted/30 p-3">
      <Tooltip>
        <TooltipTrigger asChild>
          <h4 className="w-full truncate text-center text-sm font-semibold italic">{title}</h4>
        </TooltipTrigger>
        <TooltipContent side="top">{title}</TooltipContent>
      </Tooltip>
      {subtitle && (
        <span className="w-full truncate text-center text-xs text-muted-foreground">
          {subtitle}
        </span>
      )}
      {showRemove && onRemove && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          className="mt-1 h-6 px-2 text-xs text-muted-foreground hover:text-destructive"
        >
          <X className="mr-1 h-3 w-3" />
          {t('common.remove')}
        </Button>
      )}
    </div>
  );
}

// ─── Mobile Items Summary ───
export interface MobileItemsSummaryProps<T> {
  items: T[];
  titleField: keyof T;
  onRemoveItem?: (id: string | number) => void;
}

export function MobileItemsSummary<T extends { id: string | number }>({
  items,
  titleField,
  onRemoveItem,
}: Readonly<MobileItemsSummaryProps<T>>) {
  const { t } = useTranslation();

  return (
    <div className="border-b border-border/30 bg-muted/20 p-4 md:hidden">
      <p className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">
        {t('modules.selection.selected', { count: items.length })}
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const title = toDisplay(getValue(item, String(titleField)));
          return (
            <div
              key={item.id}
              className="flex items-center gap-1 rounded-md border border-border/50 bg-background px-2 py-1"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="max-w-[120px] truncate text-sm font-medium italic">{title}</span>
                </TooltipTrigger>
                <TooltipContent side="top">{title}</TooltipContent>
              </Tooltip>
              {onRemoveItem && items.length > 2 && (
                <button
                  onClick={() => onRemoveItem(item.id)}
                  className="ml-1 text-muted-foreground transition-colors hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
