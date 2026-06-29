/**
 * PATCH tri-state coercion for optional, nullable foreign-key / scalar fields.
 *
 * OLS update endpoints encode three intents for an optional nullable field:
 *   - `undefined` → leave the column unchanged (field absent from the PATCH),
 *   - `null` / `0` / `''` (falsy) → clear the column (`null`),
 *   - any other value → set the column, coerced to the storage type.
 *
 * Single source of truth for that mapping — the per-service inline
 * `if (dto.x === undefined) …` blocks all expand to one of these.
 */

/** Tri-state coercion of an optional FK id to `bigint | null | undefined`. */
export function resolveOptionalBigInt(
  value: string | number | null | undefined,
): bigint | null | undefined {
  if (value === undefined) return undefined;
  return value ? BigInt(value) : null;
}

/** Tri-state coercion of an optional date string to `Date | null | undefined`. */
export function resolveOptionalDate(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  return value ? new Date(value) : null;
}
