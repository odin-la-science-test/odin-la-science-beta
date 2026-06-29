import { Fragment, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, GitCompareArrows } from 'lucide-react';

import { Button, ToggleGroup, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { toast } from '@/hooks/use-toast';
import { clipboard } from '@/lib/clipboard';
import { type ComparisonItem, useComparisonStore } from '@/stores/comparison-store';

import { ItemHeader, MobileItemsSummary } from './comparison-header';
import { getComparisonCategoryLabel } from './comparison-helpers';
import { areValuesEqual, formatComparisonAsText, getValue } from './comparison-panel-utils';
import { ComparisonRowDesktop, ComparisonRowMobile } from './comparison-row';
import type { ComparisonField } from './comparison-types';

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON TAB CONTENT — Renders comparison inside a bottom panel tab
//
// Reads items/config from comparison-store (no props needed).
// Registered as a DynamicBottomTab by CollectionLayout.
// ═══════════════════════════════════════════════════════════════════════════

export function ComparisonTabContent() {
  const { t } = useTranslation();
  const items = useComparisonStore((s) => s.items);
  const config = useComparisonStore((s) => s.config);
  const onRemoveItem = useComparisonStore((s) => s.onRemoveItem);
  const [showDifferencesOnly, setShowDifferencesOnly] = useState(false);
  const [copied, setCopied] = useState(false);

  const configFields = config?.fields;
  const groupedFields = useMemo(() => {
    if (!configFields) return new Map<string, ComparisonField<ComparisonItem>[]>();
    const groups = new Map<string, ComparisonField<ComparisonItem>[]>();
    for (const field of configFields) {
      const category = field.category ?? 'general';
      const existing = groups.get(category) ?? [];
      groups.set(category, [...existing, field]);
    }
    return groups;
  }, [configFields]);

  const filterFields = useCallback(
    (fields: ComparisonField<ComparisonItem>[]) => {
      if (!showDifferencesOnly) return fields;
      return fields.filter((field) => {
        const values = items.map((item) => getValue(item, String(field.key)));
        return !areValuesEqual(values);
      });
    },
    [items, showDifferencesOnly],
  );

  const handleCopy = useCallback(async () => {
    if (!config) return;
    const text = formatComparisonAsText(items, config, t);
    const success = await clipboard.copy(text);
    if (success) {
      setCopied(true);
      toast({ title: t('modules.comparison.copiedToClipboard') });
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast({ title: t('modules.comparison.copyFailed'), variant: 'destructive' });
    }
  }, [items, config, t]);

  if (!config || items.length < 2) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        {t('modules.comparison.selectAtLeast')}
      </div>
    );
  }

  const Icon = config.icon ?? GitCompareArrows;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/30 px-4 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate text-sm font-medium">
            {t('modules.comparison.title')} ({items.length})
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ToggleGroup
            size="sm"
            aria-label={t('modules.comparison.differences')}
            options={[
              { value: 'total', label: t('common.total') },
              { value: 'differences', label: t('modules.comparison.differences') },
            ]}
            value={showDifferencesOnly ? 'differences' : 'total'}
            onChange={(val) => setShowDifferencesOnly(val === 'differences')}
            className="hidden sm:inline-flex"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={() => void handleCopy()}>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-green-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">{t('modules.comparison.copyComparison')}</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Mobile: Items Summary */}
      <MobileItemsSummary
        items={items}
        titleField={String(config.titleField)}
        onRemoveItem={onRemoveItem ?? undefined}
      />

      {/* Desktop: Item Headers */}
      <div
        className="hidden shrink-0 gap-2 overflow-x-auto border-b border-border/30 bg-muted/20 px-4 py-2 md:grid"
        style={{ gridTemplateColumns: `140px repeat(${items.length}, 1fr)` }}
      >
        <div />
        {items.map((item) => (
          <ItemHeader
            key={item.id}
            item={item}
            titleField={String(config.titleField)}
            subtitleField={config.subtitleField}
            onRemove={onRemoveItem ? () => onRemoveItem(item.id) : undefined}
            showRemove={items.length > 2}
          />
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-6 md:space-y-2">
          {Array.from(groupedFields.entries()).map(([category, fields]) => {
            const filteredFields = filterFields(fields);
            if (filteredFields.length === 0) return null;
            return (
              <div key={category} className="space-y-2 md:space-y-1">
                {category !== 'general' && (
                  <h3 className="px-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                    {getComparisonCategoryLabel(category, t)}
                  </h3>
                )}
                <div className="space-y-3 md:space-y-1">
                  {filteredFields.map((field) => (
                    <Fragment key={String(field.key)}>
                      <ComparisonRowDesktop field={field} items={items} isHighlighted={true} />
                      <ComparisonRowMobile
                        field={field}
                        items={items}
                        isHighlighted={true}
                        config={config}
                      />
                    </Fragment>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
