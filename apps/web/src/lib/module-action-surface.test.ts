import { describe, expect, it } from 'vitest';

import { deriveActionSurface, distributeActions } from './module-action-surface';
import type { ModuleAction } from './module-registry/types';

// Minimal ModuleAction factory — only the descriptor fields matter to the
// derivation; the rest satisfy the type.
function action(partial: Partial<ModuleAction> & { id: string }): ModuleAction {
  return {
    labelKey: `label.${partial.id}`,
    icon: 'circle',
    mobile: true,
    action: () => {},
    ...partial,
  };
}

const desktop = { isMobile: false };
const mobile = { isMobile: true };

describe('deriveActionSurface', () => {
  it('routes context:selection to the contextual bar', () => {
    expect(deriveActionSurface(action({ id: 'del', context: 'selection' }), desktop)).toBe(
      'contextual',
    );
  });

  it('routes context:item to the item menu', () => {
    expect(deriveActionSurface(action({ id: 'dup', context: 'item' }), desktop)).toBe('item-menu');
  });

  it('routes category:representation to the representation slot', () => {
    expect(deriveActionSurface(action({ id: 'view', category: 'representation' }), desktop)).toBe(
      'band-representation',
    );
  });

  it('turns a primary create action into a FAB on mobile only', () => {
    const create = action({ id: 'new', category: 'create', priority: 'primary' });
    expect(deriveActionSurface(create, mobile)).toBe('fab');
    expect(deriveActionSurface(create, desktop)).toBe('band-primary');
  });

  it('routes always+primary to the primary band, secondary/rare to overflow', () => {
    expect(deriveActionSurface(action({ id: 'a', priority: 'primary' }), desktop)).toBe(
      'band-primary',
    );
    expect(deriveActionSurface(action({ id: 'b', priority: 'secondary' }), desktop)).toBe(
      'band-overflow',
    );
    expect(deriveActionSurface(action({ id: 'c', priority: 'rare' }), desktop)).toBe(
      'band-overflow',
    );
  });

  it('defaults a bare action (no descriptor) to the overflow', () => {
    expect(deriveActionSurface(action({ id: 'bare' }), desktop)).toBe('band-overflow');
  });
});

describe('distributeActions', () => {
  it('caps the primary zone at 3 and spills the rest to overflow', () => {
    const actions = [
      action({ id: 'p1', priority: 'primary' }),
      action({ id: 'p2', priority: 'primary' }),
      action({ id: 'p3', priority: 'primary' }),
      action({ id: 'p4', priority: 'primary' }),
      action({ id: 's1', priority: 'secondary' }),
    ];
    const buckets = distributeActions(actions, desktop);

    expect(buckets['band-primary'].map((a) => a.id)).toEqual(['p1', 'p2', 'p3']);
    // The 4th primary spills to the FRONT of overflow, ahead of the secondary.
    expect(buckets['band-overflow'].map((a) => a.id)).toEqual(['p4', 's1']);
  });

  it('respects a custom primary cap', () => {
    const actions = [
      action({ id: 'p1', priority: 'primary' }),
      action({ id: 'p2', priority: 'primary' }),
    ];
    const buckets = distributeActions(actions, desktop, 1);
    expect(buckets['band-primary'].map((a) => a.id)).toEqual(['p1']);
    expect(buckets['band-overflow'].map((a) => a.id)).toEqual(['p2']);
  });

  it('separates selection-context actions from the band', () => {
    const buckets = distributeActions(
      [
        action({ id: 'new', category: 'create', priority: 'primary' }),
        action({ id: 'compare', context: 'selection' }),
      ],
      desktop,
    );
    expect(buckets['band-primary'].map((a) => a.id)).toEqual(['new']);
    expect(buckets.contextual.map((a) => a.id)).toEqual(['compare']);
  });
});
