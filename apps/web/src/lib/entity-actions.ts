import type { ReactNode } from 'react';

// ═══════════════════════════════════════════════════════════════════════════
// ENTITY ACTIONS — single source of truth for the AgDR-LOCAL-0021 §5 favorite-
// label + overlay resolution contract, shared by createCollectionPage and
// createDrilldownPage so a §5 change is made once (do NOT re-inline the IIFE).
// ═══════════════════════════════════════════════════════════════════════════

/**
 * AgDR-LOCAL-0021 §5 entity-actions config: favorite MUST supply getLabel/getRoute
 * resolvers (an object, never a raw id) when enabled; annotations/signets/activity
 * default-on to the canonical entity slug, each opt-out-able with `false`.
 */
export type EntityActionsConfig<T> =
  | false
  | {
      annotations?: false | { entityType: string };
      activity?: false | { entityType: string };
      signets?: false | { moduleId: string };
      favorite: false | { getLabel: (item: T) => string; getRoute: (item: T) => string };
      renderFavoriteAction?: (props: { entityId: number }) => ReactNode;
    };

/** An overlay defaults-on to `fallback` unless the config opts out with `false`. */
function overlayOrOff<D>(value: false | D | undefined, fallback: D): D | undefined {
  return value === false ? undefined : (value ?? fallback);
}

/**
 * Resolve the §5 contract into the shape CollectionLayout consumes: favorite is on
 * only when the config supplies the resolver object; annotations + signets default-on
 * to `entitySlug` (the canonical AgDR-0231 slug, not the page-config moduleKey) unless
 * opted out. `includeActivity` adds the AgDR-LOCAL-0032 audit-trail overlay — collection
 * only; drill-down sub-entities have no canonical audit slug (§3), so it is omitted there.
 */
export function resolveEntityActions<T>(
  entityActions: EntityActionsConfig<T> | undefined,
  entitySlug: string,
  options?: { includeActivity?: boolean },
) {
  if (entityActions === false) return undefined;
  // `undefined` (entityActions omitted) ⇒ favorite OFF, overlays still default-on.
  const ea: Partial<Exclude<EntityActionsConfig<T>, false>> = entityActions ?? {};
  const favorite = typeof ea.favorite === 'object' ? ea.favorite : undefined;
  return {
    favorite: !!favorite,
    getFavoriteLabel: favorite?.getLabel,
    getFavoriteRoute: favorite?.getRoute,
    entitySlug,
    annotations: overlayOrOff(ea.annotations, { entityType: entitySlug }),
    signets: overlayOrOff(ea.signets, { moduleId: entitySlug }),
    renderFavoriteAction: ea.renderFavoriteAction,
    ...(options?.includeActivity
      ? { activity: overlayOrOff(ea.activity, { entityType: entitySlug }) }
      : {}),
  };
}
