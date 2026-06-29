/**
 * Escape one CSV cell: spreadsheet-formula-injection neutralisation (OWASP) +
 * RFC 4180 quoting.
 *
 * 1. **Formula injection** — a cell whose first character is `=`, `+`, `-`, `@`,
 *    TAB (0x09) or CR (0x0D) is prefixed with a single quote so Excel / Google
 *    Sheets / LibreOffice render it as text instead of evaluating it as a
 *    formula (e.g. `=HYPERLINK(...)`, `=cmd|...`, `+`/`-`/`@` lead-ins). User-
 *    controlled export fields (names, notes, suppliers, …) must pass through
 *    this before being written to a CSV. (OWASP "CSV Injection".)
 * 2. **Quoting** — values containing a comma, double-quote or newline are wrapped
 *    in double quotes with embedded quotes doubled.
 *
 * Replaces the per-module `private escapeCsv` copies (single source of truth,
 * AgDR-0029 — no duplicated logic), which quoted but did NOT neutralise formulas.
 */
const FORMULA_TRIGGERS = new Set(['=', '+', '-', '@', '\t', '\r']);

export function escapeCsvCell(value: string): string {
  let cell = value;
  if (FORMULA_TRIGGERS.has(cell.charAt(0))) {
    cell = `'${cell}`;
  }
  if (cell.includes(',') || cell.includes('"') || cell.includes('\n') || cell.includes('\r')) {
    return `"${cell.replaceAll('"', '""')}"`;
  }
  return cell;
}
