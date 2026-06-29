/**
 * Characterization tests for createCrudHooks — the central CRUD hook factory
 * consumed by 25 feature modules (notes, contacts, signets, …). They pin the
 * factory's *observable* contract — generated hook surface, query-key shape,
 * which api method each hook calls, event-bus emissions, activity logging,
 * history refresh — so the cognitive-complexity refactor of createCrudHooks
 * (39 → ≤15, see ALIGNMENT.local.md §eslint cognitive-complexity) can proceed
 * without silent multi-module regression. The factory currently has zero test
 * coverage, so this file is the safety net that has to exist before the refactor.
 *
 * NB: createCrudHooks calls no React hook at factory-call time — the generated
 * hooks (useList, useCreate, …) invoke useQuery/useMutation only when called.
 * So surface assertions call the factory directly; behaviour assertions render
 * the generated hook via renderHook + a QueryClient/i18n wrapper.
 */
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import i18n from '@/i18n';
import { eventBus } from '@/lib/event-bus';
import { registry } from '@/lib/module-registry/registry';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';
import { useHistoryStore } from '@/stores/history-store';
import { createTestQueryClient } from '@/test/test-utils';

import { createCrudHooks } from './create-crud-hooks';

interface Item {
  id: number;
  title: string;
}
interface CreateItem {
  title: string;
}
interface UpdateItem {
  title?: string;
}

const ACCENT = '#7c3aed';
const ACTIVITY_LOG = { translationPrefix: 'activity.notes', accentColor: ACCENT };

/**
 * A fake CrudModuleApi: every method is a spy returning an Axios-shaped { data }.
 * Typed `any` (no-explicit-any is off in test files) so it satisfies the generic
 * CrudModuleApi parameter without an `as` cast — consistent-type-assertions stays
 * enforced for apps/web tests. `overrides` lets a test drop methods (sub-resource
 * negative case) or change a return.
 */
function makeApi(overrides: Record<string, unknown> = {}): any {
  return {
    getAll: vi.fn((params?: unknown) => Promise.resolve({ data: [{ id: 1, title: 'a' }], params })),
    getById: vi.fn((id: number) => Promise.resolve({ data: { id, title: 'a' } })),
    search: vi.fn((q: string) => Promise.resolve({ data: [{ id: 2, title: q }] })),
    create: vi.fn((data: Record<string, unknown>) =>
      Promise.resolve({ data: { id: 99, ...data } }),
    ),
    update: vi.fn((id: number, data: Record<string, unknown>) =>
      Promise.resolve({ data: { id, ...data } }),
    ),
    delete: vi.fn((_id: number) => Promise.resolve({ data: undefined })),
    restore: vi.fn((id: number) => Promise.resolve({ data: { id, title: 'restored' } })),
    batchDelete: vi.fn((_ids: number[]) => Promise.resolve({ data: undefined })),
    togglePin: vi.fn((id: number) => Promise.resolve({ data: { id, title: 'a' } })),
    addItems: vi.fn((_parentId: number, _data: unknown) => Promise.resolve({ data: { id: 1 } })),
    removeItems: vi.fn((_parentId: number, _subId: number) => Promise.resolve({ data: undefined })),
    ...overrides,
  };
}

/** Fresh QueryClient + i18n wrapper, one client per renderHook call. */
function makeWrapper() {
  const client = createTestQueryClient();
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </I18nextProvider>
    );
  };
}

let recordSpy: ReturnType<typeof vi.spyOn>;
let emitSpy: ReturnType<typeof vi.spyOn>;
let logSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  // create/update/delete record a reversible command on the history store
  // (AgDR-0197). Spy so we can observe recording without growing the real log.
  recordSpy = vi.spyOn(useHistoryStore.getState(), 'record').mockImplementation(() => undefined);
  // emit / addLogEntry call through (harmless: no listeners; adds an in-memory log
  // entry) — we only need to observe their arguments.
  emitSpy = vi.spyOn(eventBus, 'emit');
  logSpy = vi.spyOn(useBottomPanelStore.getState(), 'addLogEntry');
});

describe('createCrudHooks — generated hook surface', () => {
  it('exposes the standard hook set with default options', () => {
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(makeApi(), 'notes');
    for (const name of [
      'keys',
      'useList',
      'useDetail',
      'useSearch',
      'useCreate',
      'useUpdate',
      'useDelete',
      'useRestore',
      'useBatchDelete',
    ]) {
      expect(crud).toHaveProperty(name);
    }
  });

  it('adds a useToggle{Field} hook per declared toggle', () => {
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(makeApi(), 'notes', {
      toggles: ['pin', 'favorite'],
    });
    expect(crud).toHaveProperty('useTogglePin');
    expect(crud).toHaveProperty('useToggleFavorite');
  });

  it('omits toggle hooks when none are declared', () => {
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(makeApi(), 'notes');
    expect(crud).not.toHaveProperty('useTogglePin');
  });

  it('adds useAdd/useRemove{Sub} hooks only when the api carries the method', () => {
    const withMethods = createCrudHooks<Item, CreateItem, UpdateItem>(makeApi(), 'signets', {
      subResources: ['items'],
    });
    expect(withMethods).toHaveProperty('useAddItems');
    expect(withMethods).toHaveProperty('useRemoveItems');

    // api missing addItems/removeItems → the probe `if (api[method])` skips both.
    const withoutMethods = createCrudHooks<Item, CreateItem, UpdateItem>(
      makeApi({ addItems: undefined, removeItems: undefined }),
      'signets',
      { subResources: ['items'] },
    );
    expect(withoutMethods).not.toHaveProperty('useAddItems');
    expect(withoutMethods).not.toHaveProperty('useRemoveItems');
  });
});

describe('createCrudHooks — query keys', () => {
  it('builds the documented key hierarchy', () => {
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(makeApi(), 'notes');
    expect(crud.keys.all).toEqual(['notes']);
    expect(crud.keys.list()).toEqual(['notes', 'list']);
    expect(crud.keys.list({ collectionId: 3 })).toEqual(['notes', 'list', { collectionId: 3 }]);
    expect(crud.keys.detail(5)).toEqual(['notes', 'detail', 5]);
    expect(crud.keys.search('q')).toEqual(['notes', 'search', 'q']);
  });
});

describe('createCrudHooks — query hooks', () => {
  it('useList fetches via api.getAll and returns res.data', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes');
    const { result } = renderHook(() => crud.useList(), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.getAll).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual([{ id: 1, title: 'a' }]);
  });

  it('useDetail is disabled for a null id and enabled for a real id', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes');

    const disabled = renderHook(() => crud.useDetail(null), { wrapper: makeWrapper() });
    expect(disabled.result.current.fetchStatus).toBe('idle');
    expect(api.getById).not.toHaveBeenCalled();

    const enabled = renderHook(() => crud.useDetail(5), { wrapper: makeWrapper() });
    await waitFor(() => expect(enabled.result.current.isSuccess).toBe(true));
    expect(api.getById).toHaveBeenCalledWith(5);
  });

  it('useSearch is disabled below 2 chars and queries at/above 2 chars', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes');

    const short = renderHook(() => crud.useSearch('a'), { wrapper: makeWrapper() });
    expect(short.result.current.fetchStatus).toBe('idle');
    expect(api.search).not.toHaveBeenCalled();

    const ok = renderHook(() => crud.useSearch('ab'), { wrapper: makeWrapper() });
    await waitFor(() => expect(ok.result.current.isSuccess).toBe(true));
    expect(api.search).toHaveBeenCalledWith('ab');
  });
});

describe('createCrudHooks — optimistic mutation hooks (default)', () => {
  it('useCreate posts, emits the created event with a singular key, logs, records a command', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes', {
      events: { created: 'notes:created' },
      activityLog: ACTIVITY_LOG,
    });
    const { result } = renderHook(() => crud.useCreate(), { wrapper: makeWrapper() });

    result.current.mutate({ title: 'X' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.create).toHaveBeenCalledWith({ title: 'X' });
    // create/update emit under the singular module name ('notes' → 'note').
    expect(emitSpy).toHaveBeenCalledWith(
      'notes:created',
      expect.objectContaining({ note: expect.objectContaining({ id: 99, title: 'X' }) }),
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'action', icon: 'plus', accentColor: ACCENT }),
    );
    await waitFor(() =>
      expect(recordSpy).toHaveBeenCalledWith(
        'notes',
        expect.objectContaining({
          descriptor: expect.objectContaining({ actionType: 'CREATE', entityId: 99 }),
        }),
      ),
    );
  });

  it('useUpdate puts via api.update(id, data) and emits the updated event', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes', {
      events: { updated: 'notes:updated' },
    });
    const { result } = renderHook(() => crud.useUpdate(), { wrapper: makeWrapper() });

    result.current.mutate({ id: 5, data: { title: 'Y' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.update).toHaveBeenCalledWith(5, { title: 'Y' });
    expect(emitSpy).toHaveBeenCalledWith(
      'notes:updated',
      expect.objectContaining({ note: expect.objectContaining({ id: 5, title: 'Y' }) }),
    );
  });

  it('useDelete deletes, emits the deleted event keyed by id, and logs', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes', {
      events: { deleted: 'notes:deleted' },
      activityLog: ACTIVITY_LOG,
    });
    const { result } = renderHook(() => crud.useDelete(), { wrapper: makeWrapper() });

    result.current.mutate(7);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.delete).toHaveBeenCalledWith(7);
    // delete emits a bare { id }, not a singular-keyed payload.
    expect(emitSpy).toHaveBeenCalledWith('notes:deleted', { id: 7 });
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({ icon: 'trash-2', accentColor: ACCENT }),
    );
  });
});

describe('createCrudHooks — standard (non-optimistic) mutation hooks', () => {
  it('useCreate still calls api.create when optimistic is false', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes', {
      optimistic: false,
      events: { created: 'notes:created' },
    });
    const { result } = renderHook(() => crud.useCreate(), { wrapper: makeWrapper() });

    result.current.mutate({ title: 'Z' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.create).toHaveBeenCalledWith({ title: 'Z' });
    expect(emitSpy).toHaveBeenCalledWith(
      'notes:created',
      expect.objectContaining({ note: expect.objectContaining({ title: 'Z' }) }),
    );
  });

  it('useDelete still calls api.delete when optimistic is false', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes', {
      optimistic: false,
      events: { deleted: 'notes:deleted' },
    });
    const { result } = renderHook(() => crud.useDelete(), { wrapper: makeWrapper() });

    result.current.mutate(8);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.delete).toHaveBeenCalledWith(8);
    expect(emitSpy).toHaveBeenCalledWith('notes:deleted', { id: 8 });
  });
});

describe('createCrudHooks — restore / batch / toggle / sub-resource hooks', () => {
  it('useRestore calls api.restore(id)', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes');
    const { result } = renderHook(() => crud.useRestore(), { wrapper: makeWrapper() });

    result.current.mutate(3);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.restore).toHaveBeenCalledWith(3);
  });

  it('useBatchDelete calls api.batchDelete(ids) and records one DELETE command per id', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes');
    const { result } = renderHook(() => crud.useBatchDelete(), { wrapper: makeWrapper() });

    result.current.mutate([1, 2, 3]);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.batchDelete).toHaveBeenCalledWith([1, 2, 3]);
    // AgDR-0197: bulk delete is now reversible — one command per id (was unrecorded).
    expect(recordSpy).toHaveBeenCalledTimes(3);
    expect(recordSpy).toHaveBeenLastCalledWith(
      'notes',
      expect.objectContaining({
        descriptor: expect.objectContaining({ actionType: 'DELETE', entityId: 3 }),
      }),
    );
  });

  it('useTogglePin calls the reflectively-resolved api.togglePin(id) and logs', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes', {
      toggles: ['pin'],
      activityLog: ACTIVITY_LOG,
    });
    // Present because 'pin' is declared; `!` mirrors the production consumer idiom
    // (features/notes/hooks.ts) since the template-literal index is optional under
    // noUncheckedIndexedAccess.
    const useTogglePin = crud.useTogglePin!;
    const { result } = renderHook(() => useTogglePin(), { wrapper: makeWrapper() });

    result.current.mutate(1);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.togglePin).toHaveBeenCalledWith(1);
    expect(logSpy).toHaveBeenCalledWith(expect.objectContaining({ accentColor: ACCENT }));
  });

  it('useAddItems / useRemoveItems call the matching sub-resource api method', async () => {
    const api = makeApi();
    // sub-resource hooks return `unknown` from the factory's index signature;
    // bind via an any local so .mutate is callable without an `as` cast.
    const crud: any = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'signets', {
      subResources: ['items'],
    });

    const add = renderHook(() => crud.useAddItems(), { wrapper: makeWrapper() });
    add.result.current.mutate({ parentId: 1, data: { foo: 'bar' } });
    await waitFor(() => expect(add.result.current.isSuccess).toBe(true));
    expect(api.addItems).toHaveBeenCalledWith(1, { foo: 'bar' });

    const remove = renderHook(() => crud.useRemoveItems(), { wrapper: makeWrapper() });
    remove.result.current.mutate({ parentId: 1, subId: 2 });
    await waitFor(() => expect(remove.result.current.isSuccess).toBe(true));
    expect(api.removeItems).toHaveBeenCalledWith(1, 2);
  });
});

describe('createCrudHooks — activity-log derivation from the registry', () => {
  it('derives the accent color from the module registry when moduleId is given', async () => {
    // registry is empty in an isolated test; stub getById so deriveActivityLog
    // resolves a config. Helper returns `any` to satisfy ModuleDefinition without a cast.
    const fakeModule = (accentColor: string): any => ({ accentColor });
    vi.spyOn(registry, 'getById').mockReturnValue(fakeModule(ACCENT));

    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes', {
      moduleId: 'notes',
    });
    const { result } = renderHook(() => crud.useCreate(), { wrapper: makeWrapper() });

    result.current.mutate({ title: 'X' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(logSpy).toHaveBeenCalledWith(expect.objectContaining({ accentColor: ACCENT }));
  });

  it('does not log activity when neither moduleId nor explicit config resolves', async () => {
    const api = makeApi();
    const crud = createCrudHooks<Item, CreateItem, UpdateItem>(api, 'notes');
    const { result } = renderHook(() => crud.useCreate(), { wrapper: makeWrapper() });

    result.current.mutate({ title: 'X' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(logSpy).not.toHaveBeenCalled();
  });
});
