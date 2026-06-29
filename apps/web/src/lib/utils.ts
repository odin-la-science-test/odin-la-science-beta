import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { neutralizeCSVFormula, triggerDownload } from './export';
import { logger } from './logger';
import { toDisplay } from './to-display';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Type guard: narrows `unknown` to a string-indexable object (non-null). */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Upper-case the first character of a string (ASCII-only, leaves the rest as-is). */
export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Convert kebab-case to camelCase: 'cell-count' → 'cellCount'.
 *
 * Single source of truth for the module-scope → i18n label-namespace segment
 * (the activity panel's `activity.<module>` and the history log's
 * `history.<module>.<op>`, AgDR-0231) — do NOT re-declare.
 */
export function kebabToCamel(value: string): string {
  return value.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

/**
 * Resolve a value from an object via a dot-notation key (e.g. "location.name").
 *
 * Single source of truth — table cells, card fields, collection sorting/filtering
 * and the comparison panel all read nested fields the same way; do NOT re-inline
 * the `key.split('.')` walk.
 */
export function getNestedValue(obj: unknown, key: string): unknown {
  const keys = key.split('.');
  let value: unknown = obj;
  for (const k of keys) {
    value = isRecord(value) ? value[k] : undefined;
  }
  return value;
}

// ═══════════════════════════════════════════════════════════════════════════
// CSV EXPORT UTILITY
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Escapes a CSV field value to handle special characters
 */
function escapeCSVField(value: unknown): string {
  if (value === null || value === undefined) return '';

  let str: string;

  // Handle arrays of objects (like ApiCode[])
  if (Array.isArray(value)) {
    str = value
      .map((item: unknown) => {
        if (typeof item === 'object' && item !== null) {
          // Special handling for ApiCode objects
          if ('gallery' in item && 'code' in item) {
            return `${toDisplay(item.gallery)}: ${toDisplay(item.code)}`;
          }
          return JSON.stringify(item);
        }
        return String(item);
      })
      .join(' | ');
  } else {
    str = toDisplay(value);
  }

  // Neutralise spreadsheet formula injection (CWE-1236) BEFORE quoting, so every
  // export inherits the defence from this one canonical helper.
  str = neutralizeCSVFormula(str);

  // If the field contains comma, quote, or newline, wrap it in quotes and escape internal quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Exports data to CSV file and triggers download
 *
 * @param data - Array of objects to export
 * @param filename - Name of the file to download (without extension)
 * @param columns - Optional array of column configurations. If not provided, all object keys are used.
 *
 * @example
 * exportToCSV(bacteria, 'bacteria', [
 *   { key: 'id', header: 'ID' },
 *   { key: 'species', header: 'Species' },
 *   { key: 'gram', header: 'Gram Type' }
 * ]);
 */
export function exportToCSV<T extends Record<string, unknown>>(
  data: T[],
  filename: string,
  columns?: { key: keyof T; header: string }[],
) {
  if (!data || data.length === 0) {
    logger.warn('No data to export');
    return;
  }

  // If no columns specified, use all keys from first object
  const cols =
    columns ??
    Object.keys(data[0]!).map((key) => ({
      key: key,
      header: key,
    }));

  // Build CSV header
  const headers = cols.map((col) => escapeCSVField(col.header)).join(',');

  // Build CSV rows
  const rows = data.map((item) => cols.map((col) => escapeCSVField(item[col.key])).join(','));

  // Combine header and rows
  const csv = [headers, ...rows].join('\n');

  // Create blob and download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${filename}.csv`);
}
