/**
 * Narrow a runtime string (already validated by the controller's Zod
 * validation pipe) to a Prisma enum member without a type assertion.
 *
 * Prisma generates each enum as a runtime `as const` object plus a matching
 * union type, so we can match the incoming value against the object's values
 * and let the predicate-free `.find` carry the literal type through. Returns
 * `undefined` for nullish or out-of-set input — for validated inputs this is
 * the value itself, so behaviour is identical to the previous `value as Enum`.
 *
 * @example
 *   status: coerceEnum(TicketStatus, dto.status) ?? TicketStatus.OPEN
 */
export function coerceEnum<T extends string>(
  enumObject: Record<string, T>,
  value: string | null | undefined,
): T | undefined {
  if (value == null) return undefined;
  return Object.values(enumObject).find((member) => member === value);
}
