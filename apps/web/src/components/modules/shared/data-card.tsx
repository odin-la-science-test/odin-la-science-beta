import { type KeyboardEvent, type MouseEvent, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { useDensity } from '@/hooks/use-density';
import { toDisplay } from '@/lib/to-display';
import { cn, getNestedValue } from '@/lib/utils';

import type { CardConfig } from '../types';
import { Badge } from './badge';
import { FieldGrid } from './field-grid';
import { SelectionCheckbox } from './selection-checkbox';

// ─── Single Card Component ───

function confidenceVariant(score: number | undefined): 'success' | 'warning' | 'secondary' {
  if ((score ?? 0) >= 80) return 'success';
  if ((score ?? 0) >= 50) return 'warning';
  return 'secondary';
}

interface DataCardProps<T extends { id: string | number }> {
  item: T;
  config: CardConfig<T>;
  isSelected: boolean;
  onSelect?: (item: T) => void;
  index: number;
  isSelectionMode?: boolean;
  isChecked?: boolean;
  onToggleSelection?: (item: T) => void;
  isSelectionDisabled?: boolean;
}

export function DataCard<T extends { id: string | number }>({
  item,
  config,
  isSelected,
  onSelect,
  index,
  isSelectionMode = false,
  isChecked = false,
  onToggleSelection,
  isSelectionDisabled = false,
}: Readonly<DataCardProps<T>>) {
  const { t } = useTranslation();
  const d = useDensity();

  const getValue = useCallback((key: string): unknown => getNestedValue(item, key), [item]);

  const title = toDisplay(getValue(String(config.titleField)));
  const subtitle = config.subtitleField
    ? toDisplay(getValue(String(config.subtitleField)))
    : undefined;
  const description = config.descriptionField
    ? toDisplay(getValue(String(config.descriptionField)))
    : undefined;
  const rawConfidence = getValue('confidenceScore');
  const confidenceScore = typeof rawConfidence === 'number' ? rawConfidence : undefined;

  const handleClick = () => {
    if (isSelectionMode) {
      onToggleSelection?.(item);
    } else {
      onSelect?.(item);
    }
  };

  const handleCheckboxClick = (e: MouseEvent) => {
    e.stopPropagation();
    onToggleSelection?.(item);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  const isPressed = isSelectionMode ? isChecked : isSelected;

  const confidenceBadgeVariant = confidenceVariant(confidenceScore);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      role="button"
      tabIndex={0}
      aria-pressed={isPressed}
      aria-label={title}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-xl bg-card transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring',
        !isSelectionMode && isSelected && 'bg-muted',
        !isSelectionMode && !isSelected && 'hover:bg-muted',
        isSelectionMode && isChecked && 'bg-muted ring-2 ring-primary',
        isSelectionMode && !isChecked && 'hover:bg-muted/50',
        isSelectionMode && isSelectionDisabled && !isChecked && 'opacity-60',
      )}
    >
      {onToggleSelection && (
        <SelectionCheckbox
          isSelected={isChecked}
          isDisabled={isSelectionDisabled}
          onClick={handleCheckboxClick}
          aria-label={t('common.selectRow')}
          // AgDR-LOCAL-0025: the checkbox IS the entry into selection — shown in
          // selection mode or when checked. Otherwise: always visible+tappable on
          // touch (< lg, no hover), and hover-revealed on lg+ (where it stays out
          // of the way and doesn't intercept card clicks until hovered).
          className={cn(
            'absolute top-3 left-3 z-10 transition-opacity',
            isSelectionMode || isChecked
              ? 'opacity-100'
              : 'opacity-100 lg:pointer-events-none lg:opacity-0 lg:group-hover:pointer-events-auto lg:group-hover:opacity-100 lg:focus-visible:pointer-events-auto lg:focus-visible:opacity-100',
          )}
        />
      )}

      {/* Header: Avatar + Title + Confidence */}
      <div
        className={cn(
          'flex items-start justify-between gap-3',
          d.cardHeaderPadding,
          isSelectionMode && 'pl-12',
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {config.avatarRender?.(item)}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold text-foreground italic">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{subtitle}</p>
            )}
          </div>
        </div>
        {confidenceScore !== undefined && (
          <Badge variant={confidenceBadgeVariant} size="sm" className="shrink-0 font-bold">
            {confidenceScore}%
          </Badge>
        )}
      </div>

      {/* Badges Section */}
      {config.badges && config.badges.length > 0 && (
        <div className={cn(d.cardSectionPadding, 'bg-muted/20')}>
          <FieldGrid
            fields={config.badges}
            item={item}
            getValue={getValue}
            columns={config.badges.length <= 2 ? 2 : 3}
          />
        </div>
      )}

      {/* Description */}
      {description && (
        <div className={cn(d.cardSectionPadding, 'bg')}>
          <p className="line-clamp-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground/80">{config.descriptionLabel}: </span>
            {description}
          </p>
        </div>
      )}

      {/* Info Fields Section */}
      {config.infoFields && config.infoFields.length > 0 && (
        <div className={cn(d.cardSectionPadding, 'bg-muted/20')}>
          <FieldGrid
            fields={config.infoFields}
            item={item}
            getValue={getValue}
            columns={config.infoFields.length <= 2 ? 2 : 3}
          />
        </div>
      )}
    </motion.div>
  );
}

// ─── Loading Skeleton ───
export function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-border bg-card p-5">
      <div className="mb-3">
        <div className="mb-2 h-5 w-3/4 rounded bg-muted/50" />
        <div className="h-4 w-1/2 rounded bg-muted/30" />
      </div>
      <div className="mb-3 flex gap-2">
        <div className="h-6 w-16 rounded-full bg-muted/30" />
        <div className="h-6 w-20 rounded-full bg-muted/30" />
      </div>
      <div className="mb-3 space-y-2">
        <div className="h-4 w-full rounded bg-muted/30" />
        <div className="h-4 w-2/3 rounded bg-muted/30" />
      </div>
      <div
        className="grid gap-2 border-t border-border/30 pt-3"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))' }}
      >
        {[1, 2, 3].map((i) => (
          <div key={i} className="text-center">
            <div className="mx-auto mb-1 h-3 w-12 rounded bg-muted/30" />
            <div className="mx-auto h-4 w-8 rounded bg-muted/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
