/**
 * Narrow an `unknown` (parsed JSON, Express `req.cookies`/`req.user`, Prisma
 * `JsonValue` columns, …) to an indexable object without a type assertion.
 * Returns `false` for `null` and non-objects, so a truthy result lets callers
 * read members as `unknown` and narrow each with `typeof`.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Coerce a Prisma `Json` column (or any `unknown`) to a `string[]`, dropping non-strings. */
export function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

/** Coerce a Prisma `Json` column (or any `unknown`) to a `Record<string, number>`, dropping non-numbers. */
export function toNumberRecord(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number',
    ),
  );
}
