/**
 * Safely converts an unknown value to a display string, avoiding the
 * `"[object Object]"` produced by `String(obj)` / `` `${obj}` ``.
 *
 * Routing:
 * - `null` / `undefined` → `fallback` (default `''`)
 * - `string` → returned as-is
 * - number / bigint / boolean → `String(value)`
 * - `symbol` → `value.toString()` (e.g. `"Symbol(x)"`)
 * - `function` → `'[function]'` (never dumps source)
 * - object / array → `JSON.stringify` (unambiguous; `'[object]'` on circular refs)
 *
 * Used wherever a `getValue(): unknown` cell value is rendered — the comparison
 * panel, the generic data-table and the CSV export utilities — so an object value
 * shows its JSON instead of the useless default object stringification.
 */
export function toDisplay(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'symbol') return value.toString();
  if (typeof value === 'function') return '[function]';
  // Only objects / arrays remain.
  try {
    return JSON.stringify(value);
  } catch {
    // Circular reference — JSON.stringify throws.
    return '[object]';
  }
}
