// ═══════════════════════════════════════════════════════════════════════════
// JSON ⨯ BigInt — single source of truth for crossing OLS BigInt ids over the
// JSON boundary. OLS ids are BigInt, which JSON.stringify cannot serialize (it
// throws); the only lossless JSON representation is their decimal string. Both
// the GDPR export clone and the idempotency replay store key on THIS convention,
// so a change (e.g. wrapping ids in a typed envelope) happens in one place.
// (Lives next to coerce-optional.ts — the canonical home for BigInt id helpers.)
// ═══════════════════════════════════════════════════════════════════════════

/** `JSON.stringify` replacer: BigInt → its lossless decimal string; all else passthrough. */
export function jsonReplacerBigInt(_key: string, value: unknown): unknown {
  return typeof value === 'bigint' ? value.toString() : value;
}

/**
 * JSON-safe deep clone of a value containing BigInt / Date. BigInt ids become
 * strings (via {@link jsonReplacerBigInt}); Dates serialize to ISO strings via
 * Date#toJSON. The round-trip renders both safely for storage / transport.
 */
export function toJsonSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, jsonReplacerBigInt)) as T;
}
