import { beforeEach, describe, expect, it, vi } from 'vitest';

import { filterAccessibleModules, registry } from './registry';
import type { ModuleDefinition } from './types';

// register() calls i18n.exists() in DEV — stub it so it never warns/throws.
vi.mock('@/i18n', () => ({ default: { exists: () => true } }));

// AgDR-0111 coverage: the ModuleRegistry singleton is the central index every
// shell component reads from. Its type is large; this factory supplies only the
// fields the registry indexes/aggregates, via a structural cast on a typed
// variable (test-only — avoids the full LazyExoticComponent route plumbing).
let seq = 0;
function makeModule(
  overrides: Partial<ModuleDefinition> & { path?: string } = {},
): ModuleDefinition {
  seq += 1;
  const { path, ...rest } = overrides;
  const id = rest.id ?? `mod-${seq}`;
  const base: Record<string, unknown> = {
    id,
    moduleKey: `KEY_${id}`,
    translationKey: `${id}.title`,
    icon: 'flask-conical',
    accentColor: '250 60% 50%',
    platform: 'lab',
    kind: 'product',
    route: { path: path ?? id },
    ...rest,
  };
  return base as unknown as ModuleDefinition;
}

describe('ModuleRegistry (singleton) — AgDR-0111 coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers a module and indexes it by id, moduleKey, and route path', () => {
    const before = registry.size;
    const mod = makeModule({ id: 'reg-a', path: 'lab/reg-a' });
    registry.register(mod);

    expect(registry.size).toBe(before + 1);
    expect(registry.has('reg-a')).toBe(true);
    expect(registry.getById('reg-a')).toBe(mod);
    expect(registry.getByModuleKey('KEY_reg-a')).toBe(mod);
    expect(registry.getRoutePath('reg-a')).toBe('/lab/reg-a');
  });

  it('ignores a duplicate id (first registration wins)', () => {
    const first = makeModule({ id: 'dup', translationKey: 'first.title' });
    const second = makeModule({ id: 'dup', translationKey: 'second.title' });
    registry.register(first);
    const sizeAfterFirst = registry.size;
    registry.register(second);

    expect(registry.size).toBe(sizeAfterFirst);
    expect(registry.getById('dup')).toBe(first);
  });

  // #746: the registry no longer auto-injects a per-module collection tour.
  // Collection modules now share the single `collection` tour fired by the
  // TourLauncher (see tour-launcher.test.tsx); the registry just stores what each
  // module declares, so collection modules carry no `tour` of their own.
  it('does not inject a tour — a collection module carries no per-module tour', () => {
    registry.register(
      makeModule({ id: 'coll', platform: 'lab', collection: { views: ['table'] } }),
    );
    expect(registry.getById('coll')?.tour).toBeUndefined();
  });

  it('resolves routes exactly and by longest-prefix', () => {
    registry.register(makeModule({ id: 'bact', path: 'atlas/bacteriology' }));

    expect(registry.getByRoute('/atlas/bacteriology')?.id).toBe('bact');
    // sub-path falls back to the longest matching prefix
    expect(registry.getByRoute('/atlas/bacteriology/strain/42')?.id).toBe('bact');
    expect(registry.getByRoute('/nonexistent/path')).toBeUndefined();
  });

  it('resolves a module by its last route segment', () => {
    registry.register(makeModule({ id: 'seg-mod', path: 'lab/notes-seg' }));
    expect(registry.getBySegment('notes-seg')?.id).toBe('seg-mod');
  });

  it('groups by platform and category', () => {
    registry.register(makeModule({ id: 'cat-a', platform: 'lab', category: 'sciences' }));
    registry.register(makeModule({ id: 'cat-b', platform: 'lab', category: 'sciences' }));
    registry.register(makeModule({ id: 'cat-c', platform: 'lab', category: 'outils' }));

    const labIds = registry.getByPlatform('lab').map((m) => m.id);
    expect(labIds).toEqual(expect.arrayContaining(['cat-a', 'cat-b', 'cat-c']));

    expect(registry.getCategories('lab')).toEqual(expect.arrayContaining(['sciences', 'outils']));

    const byCat = registry.getByCategory('lab');
    expect(byCat.get('sciences')?.map((m) => m.id)).toEqual(
      expect.arrayContaining(['cat-a', 'cat-b']),
    );
    expect(byCat.get('outils')?.map((m) => m.id)).toEqual(expect.arrayContaining(['cat-c']));
  });

  it('exposes provider aggregators (arrays; only modules with an explicit tour appear in getTours)', () => {
    registry.register(makeModule({ id: 'prov', platform: 'lab' }));
    registry.register(
      makeModule({
        id: 'prov-tour',
        platform: 'lab',
        tour: [{ titleKey: 't', descriptionKey: 'd' }],
      }),
    );

    // aggregators run their filter/map without throwing and stay self-consistent
    expect(Array.isArray(registry.getSearchProviders())).toBe(true);
    expect(registry.getCommands().every((c) => c.commands.length > 0)).toBe(true);
    expect(registry.getWidgets().every((w) => w.widgets.length > 0)).toBe(true);
    expect(registry.getActivityPanels().every((p) => Boolean(p.panel))).toBe(true);
    expect(registry.getSettings().every((s) => s.sections.length > 0)).toBe(true);
    expect(registry.getSections().every((s) => s.sections.length > 0)).toBe(true);
    expect(registry.getTips().every((t) => t.tips.length > 0)).toBe(true);
    // #746: no auto-injection — a plain collection module shares the single `collection`
    // tour fired by the launcher, so it does NOT appear in getTours(); only modules with
    // an explicit (bespoke) tour do.
    expect(registry.getTours().some((t) => t.module.id === 'prov')).toBe(false);
    expect(registry.getTours().some((t) => t.module.id === 'prov-tour')).toBe(true);
  });

  it('lookups return undefined / false for unknown modules', () => {
    expect(registry.getById('does-not-exist')).toBeUndefined();
    expect(registry.getByModuleKey('NOPE')).toBeUndefined();
    expect(registry.getRoutePath('does-not-exist')).toBeUndefined();
    expect(registry.has('does-not-exist')).toBe(false);
  });
});

describe('filterAccessibleModules', () => {
  it('keeps only modules whose moduleKey passes the access predicate', () => {
    const a = makeModule({ id: 'acc-a' });
    const b = makeModule({ id: 'acc-b' });
    const allowed = new Set([a.moduleKey]);

    expect(filterAccessibleModules([a, b], (key) => allowed.has(key))).toEqual([a]);
  });

  it('returns an empty list when nothing is accessible', () => {
    expect(filterAccessibleModules([makeModule(), makeModule()], () => false)).toEqual([]);
  });
});

describe('getNotificationFeed (role accessor — AgDR-LOCAL-0030)', () => {
  it('resolves the kind:system feed host, never a kind:product notification source', () => {
    const provider = {
      useUnreadCount: () => ({ data: { count: 0 }, isLoading: false }),
      useStream: () => {},
    };
    // a PRODUCT that also emits notifications (a source) — must NOT be the feed host
    registry.register(
      makeModule({
        id: 'nf-source',
        kind: 'product',
        providesNotifications: true,
        notificationProvider: provider,
      }),
    );
    // the SYSTEM surface hosting the aggregate feed
    registry.register(
      makeModule({
        id: 'nf-feed',
        path: 'lab/nf-feed',
        kind: 'system',
        providesNotifications: true,
        notificationProvider: provider,
      }),
    );

    expect(registry.getNotificationFeed()?.id).toBe('nf-feed');
    expect(registry.getNotificationProvider()).toBe(provider);
    expect(registry.getNotificationRoutePath()).toBe('/lab/nf-feed');
  });
});
