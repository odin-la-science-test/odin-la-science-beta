import { isRecord } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// PERSIST UTILS — AgDR-0050 Tier-1 validate-and-reset for disposable UI state.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Tier-1 validated `merge` for disposable UI-preference stores (AgDR-0050
 * §`persist`). Zustand calls `merge(persistedState, currentState)` on EVERY
 * rehydrate — unlike `migrate`, which only fires on a `version` mismatch. This
 * guard therefore also catches a blob corrupted *at the current version*, which
 * `migrate` cannot.
 *
 * Posture (tolerant reader — be liberal in what you accept):
 *  - persisted blob not a plain object        → full reset to defaults;
 *  - persisted keys absent from the defaults   → ignored;
 *  - keys missing from the persisted blob      → taken from defaults;
 *  - a persisted key whose runtime kind no longer matches a non-null default
 *                                              → dropped (falls back to default);
 *  - store actions (functions) are never overridden by persisted data.
 *
 * Validation is shallow (top-level kind only). For load-bearing data that needs
 * deep validation, use an explicit Zod schema instead (AgDR-0050 Tier 2).
 */
export function validatedMerge<T extends object>() {
  return (persisted: unknown, current: T): T => {
    if (!isRecord(persisted) || Array.isArray(persisted)) return current;
    const merged: Record<string, unknown> = { ...(current as Record<string, unknown>) };
    for (const [key, def] of Object.entries(current as Record<string, unknown>)) {
      if (typeof def === 'function') continue; // never let storage override an action
      if (!(key in persisted)) continue; // missing → keep default
      const next = persisted[key];
      if (def !== null && def !== undefined && !sameKind(def, next)) continue; // type drift → keep default
      merged[key] = next;
    }
    return merged as T;
  };
}

/** Loose runtime-kind equality: array-ness, plain-object-ness, else `typeof`. */
function sameKind(a: unknown, b: unknown): boolean {
  if (Array.isArray(a)) return Array.isArray(b);
  if (typeof a === 'object') return isRecord(b) && !Array.isArray(b);
  return typeof a === typeof b;
}
