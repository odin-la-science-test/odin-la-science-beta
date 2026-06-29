import type { ReactNode } from 'react';
import type { TFunction } from 'i18next';

import { toDisplay } from '@/lib/to-display';
import { getNestedValue } from '@/lib/utils';

import { Badge } from './badge';
import { BOOLEAN_TRISTATE_SYMBOL } from './boolean-tristate';
import { getComparisonCategoryLabel } from './comparison-helpers';
import type { ComparisonConfig, ComparisonField } from './comparison-types';

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON PANEL - Utility functions
// ═══════════════════════════════════════════════════════════════════════════

/** Get a nested value from an object using dot notation. Re-exports the shared
 * {@link getNestedValue} so comparison consumers keep their existing import. */
export function getValue<T>(item: T, key: string): unknown {
  return getNestedValue(item, key);
}

/** Check if all values in an array are equal (via JSON comparison) */
export function areValuesEqual(values: unknown[]): boolean {
  if (values.length < 2) return true;
  const first = JSON.stringify(values[0]);
  return values.every((v) => JSON.stringify(v) === first);
}

/** Format a value for display in the comparison panel */
export function formatValue(value: unknown): ReactNode {
  if (value === null || value === undefined) {
    return <span className="text-muted-foreground/50">—</span>;
  }
  if (typeof value === 'boolean') {
    return value ? (
      <span className="font-medium text-success">{BOOLEAN_TRISTATE_SYMBOL.present}</span>
    ) : (
      <span className="text-muted-foreground">{BOOLEAN_TRISTATE_SYMBOL.absent}</span>
    );
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted-foreground/50">—</span>;
    return (
      <div className="flex flex-wrap gap-1">
        {value.slice(0, 3).map((v, i) => (
          <Badge key={i} variant="secondary" size="sm">
            {String(v)}
          </Badge>
        ))}
        {value.length > 3 && (
          <Badge variant="outline" size="sm">
            +{value.length - 3}
          </Badge>
        )}
      </div>
    );
  }
  if (typeof value === 'number') {
    return <span className="font-mono text-sm">{value}</span>;
  }
  return <span className="text-sm">{toDisplay(value)}</span>;
}

// ─── Plain-text formatting for clipboard copy ───

/** Format a single value as plain text */
function formatValueAsText(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean')
    return value ? BOOLEAN_TRISTATE_SYMBOL.present : BOOLEAN_TRISTATE_SYMBOL.absent;
  if (Array.isArray(value)) {
    if (value.length === 0) return '—';
    return value.map((v) => toDisplay(v)).join(', ');
  }
  return toDisplay(value);
}

/**
 * Format an entire comparison as a human-readable plain text table.
 * Used by the "Copy comparison" button.
 */
export function formatComparisonAsText<T extends { readonly id: string | number }>(
  items: readonly T[],
  config: ComparisonConfig<T>,
  t: TFunction,
): string {
  const lines: string[] = [];

  // Header with item titles
  const titles = items.map((item) => toDisplay(getValue(item, String(config.titleField))));
  lines.push(`--- ${titles.join(' | ')} ---`);
  lines.push('');

  // Group fields by category
  const groups = new Map<string, ComparisonField<T>[]>();
  for (const field of config.fields) {
    const category = field.category ?? 'general';
    const existing = groups.get(category) ?? [];
    groups.set(category, [...existing, field]);
  }

  for (const [category, fields] of groups.entries()) {
    if (category !== 'general') {
      lines.push(`[${getComparisonCategoryLabel(category, t).toUpperCase()}]`);
    }

    for (const field of fields) {
      const values = items.map((item) => formatValueAsText(getValue(item, String(field.key))));
      const isDifferent = !areValuesEqual(items.map((item) => getValue(item, String(field.key))));
      const marker = isDifferent ? '≠' : '=';
      lines.push(`  ${field.label} ${marker} ${values.join(' | ')}`);
    }

    lines.push('');
  }

  return lines.join('\n').trim();
}
