import type { ColumnDef } from '../types';

/**
 * Filter columns to include 'confidenceScore' only if data contains scores.
 */
export function filterConfidenceColumn<T extends { confidenceScore?: number | null }>(
  columns: ColumnDef<T>[],
  data: T[],
): ColumnDef<T>[] {
  const hasScore = data.some((item) => item.confidenceScore != null);
  if (!hasScore) {
    return columns.filter((col) => col.key !== 'confidenceScore');
  }
  return columns;
}

/**
 * Add 'confidenceScore' to export columns if data contains scores.
 * Inserts at index 2 by default. The `header` is passed in already translated
 * (the helper has no `t` of its own) — keeps the CSV header out of hardcoded
 * strings and inside the i18n parity gate.
 */
export function addConfidenceExportColumn<T extends { confidenceScore?: number | null }>(
  columns: { key: keyof T; header: string }[],
  data: T[],
  header: string,
  insertIndex = 2,
): { key: keyof T; header: string }[] {
  const hasScore = data.some((item) => item.confidenceScore != null);

  if (hasScore) {
    const newColumns = [...columns];
    newColumns.splice(insertIndex, 0, {
      key: 'confidenceScore',
      header,
    });
    return newColumns;
  }

  return columns;
}
