import type { ModuleAction } from '@/lib/module-registry/types';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE ACTION SURFACE DERIVATION (AgDR-LOCAL-0025)
//
// A single pure function derives an action's *surface* (which shell region it
// renders in) from its declared descriptor {category, priority, context},
// replacing the hand-picked `placement` flag. The derivation rule is identical
// in every (mode × device) state; only the rendering of a surface collapses
// responsively (the renderer caps the primary zone at 3 and overflows the rest).
//
// Surfaces (LOCAL-0025 §2):
//   band-primary        — context:always, priority:primary (≤3, capped by renderer)
//   band-overflow       — context:always, priority:secondary|rare
//   band-representation — context:always, category:representation (view toggle slot)
//   fab                 — context:always, category:create, priority:primary, MOBILE
//   contextual          — context:selection (the selection action bar)
//   item-menu           — context:item (row context menu)
// The command palette holds every action and is handled separately (AgDR-0201).
// ═══════════════════════════════════════════════════════════════════════════

export type ActionSurface =
  | 'band-primary'
  | 'band-overflow'
  | 'band-representation'
  | 'fab'
  | 'contextual'
  | 'item-menu';

export interface SurfaceState {
  /** Whether the current viewport is mobile (below the shell breakpoint). */
  isMobile: boolean;
}

/**
 * Derive the surface an action renders in, from its descriptor + the current
 * state. Pure and total: every action maps to exactly one surface. Defaults
 * mirror the AgDR — a bare action (no priority/context) is an always-available
 * secondary, i.e. it lands in the overflow.
 */
export function deriveActionSurface(action: ModuleAction, state: SurfaceState): ActionSurface {
  const context = action.context ?? 'always';

  if (context === 'selection') return 'contextual';
  if (context === 'item') return 'item-menu';

  // context === 'always' → the Module Action Band.
  if (action.category === 'representation') return 'band-representation';

  const priority = action.priority ?? 'secondary';

  if (action.category === 'create' && priority === 'primary' && state.isMobile) return 'fab';
  if (priority === 'primary') return 'band-primary';
  return 'band-overflow';
}

/** Importance order for the primary zone (most important first). */
const PRIORITY_RANK: Record<NonNullable<ModuleAction['priority']>, number> = {
  primary: 0,
  secondary: 1,
  rare: 2,
};

/**
 * Group a module's actions into their surfaces and apply the responsive caps
 * the AgDR mandates: the primary zone holds at most `primaryCap` actions
 * (ordered by importance); the rest spill into the overflow. The renderer reads
 * these buckets directly — no `placement` branching.
 */
export function distributeActions(
  actions: readonly ModuleAction[],
  state: SurfaceState,
  primaryCap = 3,
): Record<ActionSurface, ModuleAction[]> {
  const buckets: Record<ActionSurface, ModuleAction[]> = {
    'band-primary': [],
    'band-overflow': [],
    'band-representation': [],
    fab: [],
    contextual: [],
    'item-menu': [],
  };

  for (const action of actions) {
    buckets[deriveActionSurface(action, state)].push(action);
  }

  // Cap the primary zone (≤ primaryCap, ordered by importance); overflow the rest.
  buckets['band-primary'].sort(
    (a, b) => PRIORITY_RANK[a.priority ?? 'secondary'] - PRIORITY_RANK[b.priority ?? 'secondary'],
  );
  if (buckets['band-primary'].length > primaryCap) {
    const spill = buckets['band-primary'].splice(primaryCap);
    buckets['band-overflow'].unshift(...spill);
  }

  return buckets;
}
