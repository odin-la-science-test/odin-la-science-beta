// AgDR-0072 §6 — in-indicator single-flight + TTL memoize.
//
// Terminus does not cache indicator results, so at Caddy `health_interval` × N
// replicas × indicators the default uncached path multiplies DB pressure (one
// `SELECT 1` per probe). This ~TTL memoize keeps the result hot for `ttlMs` and
// collapses concurrent probes onto a single in-flight check. No
// `@nestjs/cache-manager` (forbidden by AgDR-0092) — a plain closure.
export function singleFlightTtl<T>(fn: () => Promise<T>, ttlMs = 2000): () => Promise<T> {
  let inFlight: Promise<T> | null = null;
  let cached: { at: number; value: T } | null = null;
  return async (): Promise<T> => {
    if (cached && Date.now() - cached.at < ttlMs) return cached.value;
    if (inFlight) return inFlight;
    inFlight = fn()
      .then((value) => {
        cached = { at: Date.now(), value };
        return value;
      })
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  };
}
