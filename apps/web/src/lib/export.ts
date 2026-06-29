import { logger } from '@/lib/logger';
import { toDisplay } from '@/lib/to-display';

// ═══════════════════════════════════════════════════════════════════════════
// EXPORT UTILITIES — Generic data export (CSV, JSON)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Save a Blob to disk via the createObjectURL → anchor → click → revoke ritual.
 * Single source of truth for the DOM download dance — callers must NOT
 * re-implement it (it was previously inlined across quickshare + settings).
 */
export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Neutralise CSV / spreadsheet formula injection (CWE-1236; OWASP ASVS L2 V5,
 * AgDR-0131). A cell whose first character is `=`, `+`, `-`, `@`, TAB or CR is
 * interpreted as a formula by Excel / LibreOffice Calc / Google Sheets when the
 * file is opened — e.g. `=HYPERLINK(...)` or `=cmd|'/c calc'!A1`. Prefix such a
 * value with a single quote so the spreadsheet treats the whole cell as text.
 *
 * Single source of truth for both CSV exporters (this module's `exportToCsv` and
 * `@/lib/utils`'s `exportToCSV` / `escapeCSVField`); do NOT re-inline the rule.
 */
export function neutralizeCSVFormula(str: string): string {
  const FORMULA_TRIGGERS = ['=', '+', '-', '@', '\t', '\r'];
  return str.length > 0 && FORMULA_TRIGGERS.includes(str[0]!) ? `'${str}` : str;
}

export function exportToCsv<T extends Record<string, unknown>>(data: T[], filename: string): void {
  if (data.length === 0) {
    logger.warn('exportToCsv: empty data, nothing to export');
    return;
  }

  const headers = Object.keys(data[0]!);
  const escape = (val: unknown): string => {
    const str = neutralizeCSVFormula(toDisplay(val));
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };

  const lines = [
    headers.join(','),
    ...data.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportToJson<T>(data: T[], filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}
