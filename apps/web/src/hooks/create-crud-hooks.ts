import {
  type QueryKey,
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type { CrudModuleApi } from '@/api/module-api-factory';
import i18n from '@/i18n';
import { eventBus } from '@/lib/event-bus';
import { registerModuleCommandPort } from '@/lib/history/module-command-registry';
import { recordCrudCommand } from '@/lib/history/record-command';
import { toastDeletedUndoable } from '@/lib/history/undo-toast';
import { registry } from '@/lib/module-registry/registry';
import { capitalize, kebabToCamel } from '@/lib/utils';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';

import { MIN_SEARCH_QUERY_LENGTH } from './search-config';
import { buildFieldPatch } from './use-field-patch';
import { useOptimisticMutation } from './use-optimistic-mutation';

// ═══════════════════════════════════════════════════════════════════════════
// CREATE CRUD HOOKS - Factory for generating CRUD module hooks
//
// Generates all standard React Query hooks for a CRUD module:
// useList, useDetail, useSearch, useCreate, useUpdate, useDelete,
// useRestore, useBatchDelete, useToggle{Field}, useAdd{SubResource},
// useRemove{SubResource}
//
// Create/update/delete also RECORD a reversible command on the history log
// (AgDR-0197): the central choke point where the undo/redo capability is fed.
// previousData is taken from the TanStack Query cache (standard) or the optimistic
// snapshots (optimistic), so UPDATE/DELETE are reversible without a server fetch.
// ═══════════════════════════════════════════════════════════════════════════

/** Auto-log CRUD operations to the activity panel */
export interface ActivityLogConfig {
  /** i18n key prefix, e.g. 'activity.contacts' → auto-appends '.create', '.delete' */
  translationPrefix: string;
  /** Accent color for log entries (e.g. HUGIN_PRIMARY) */
  accentColor: string;
}

export interface CrudHooksOptions {
  /** Module id from the registry — enables auto activity logging from module definition */
  moduleId?: string;
  /** Use optimistic mutations for create/update/delete (default: true) */
  optimistic?: boolean;
  /** EventBus events to emit on CRUD operations */
  events?: {
    created?: string;
    updated?: string;
    deleted?: string;
  };
  /** i18n key for delete error toast */
  deleteErrorKey?: string;
  /** Toggle field names (generates useToggle{Field} hooks) */
  toggles?: string[];
  /** Sub-resource names (generates useAdd{Name}/useRemove{Name} hooks) */
  subResources?: string[];
  /** Explicit activity log config — overrides auto-derived config from moduleId */
  activityLog?: ActivityLogConfig;
  /**
   * Whether a delete is undoable (default true). Set false for a TERMINAL delete
   * that the backend cannot restore — e.g. quickshare reclaims the files on delete
   * (AgDR-0197). When false, delete records no history command and shows no "Undo"
   * toast, so the affordance is never promised where it would fail.
   */
  undoableDelete?: boolean;
}

/** A generated toggle hook (e.g. useTogglePin) — returns a TanStack mutation. */
type ToggleHook = () => UseMutationResult<unknown, Error, number>;

/**
 * Dynamic toggle hooks exposed on the factory return value. Toggle field names
 * are only known at runtime, so the generated `useToggle{Field}` hooks are typed
 * via a template-literal key record rather than a static key per field.
 */
type ToggleHooks = Record<`useToggle${string}`, ToggleHook>;

/** Derive activity log config from the module registry */
function deriveActivityLog(moduleId?: string): ActivityLogConfig | undefined {
  if (!moduleId) return undefined;
  const mod = registry.getById(moduleId);
  if (!mod) return undefined;
  return {
    translationPrefix: `activity.${kebabToCamel(moduleId)}`,
    accentColor: mod.accentColor,
  };
}

/** Log an activity entry to the bottom panel. Usable from mutation hooks outside the factory. */
export function logActivity(
  config: ActivityLogConfig | undefined,
  operation: string,
  icon: string,
) {
  if (!config) return;
  useBottomPanelStore.getState().addLogEntry({
    type: 'action',
    message: i18n.t(`${config.translationPrefix}.${operation}`),
    icon,
    accentColor: config.accentColor,
  });
}

function createKeys(moduleName: string) {
  return {
    all: [moduleName] as const,
    list: (params?: Record<string, unknown>) =>
      [...createKeys(moduleName).all, 'list', ...(params ? [params] : [])] as const,
    detail: (id: number) => [...createKeys(moduleName).all, 'detail', id] as const,
    search: (query: string) => [...createKeys(moduleName).all, 'search', query] as const,
  };
}

// ─── previousData recovery (for reversible UPDATE/DELETE commands) ───

/** Find an entity by id in the cached detail/list queries (standard mutations). */
function findEntityInCache<T extends { id: number }>(
  queryClient: ReturnType<typeof useQueryClient>,
  keys: ReturnType<typeof createKeys>,
  id: number,
): T | undefined {
  const detail = queryClient.getQueryData<T>(keys.detail(id));
  if (detail) return detail;
  for (const [, data] of queryClient.getQueriesData<T[]>({ queryKey: keys.list() })) {
    const found = data?.find((item) => item.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Find an entity by id in the optimistic pre-mutation snapshots. */
function findInSnapshots<T extends { id: number }>(
  snapshots: [QueryKey, T[] | undefined][],
  id: number,
): T | undefined {
  for (const [, data] of snapshots) {
    const found = data?.find((item) => item.id === id);
    if (found) return found;
  }
  return undefined;
}

// ─── Optimistic mutation hook builders (avoid conditional hooks in useCreate/useUpdate/useDelete) ───

/**
 * Shared inputs for the mutation hook builders — bundled into one context so each
 * builder takes a single parameter (Sandi-Metz max-params, AgDR-0025). `scope` is
 * the canonical undo/redo log key (the registry id, AgDR-0231); `moduleName` is
 * the query-key namespace + the singular event-payload key.
 */
interface CrudMutationContext<T extends { id: number }, TCreate, TUpdate> {
  api: CrudModuleApi<T, TCreate, TUpdate>;
  keys: ReturnType<typeof createKeys>;
  moduleName: string;
  scope: string;
  events?: CrudHooksOptions['events'];
  deleteErrorKey?: string;
  activityLog?: ActivityLogConfig;
  /** False for a terminal (non-restorable) delete: skip history record + undo toast. */
  undoableDelete: boolean;
}

function useOptimisticCreate<T extends { id: number }, TCreate, TUpdate = unknown>(
  ctx: CrudMutationContext<T, TCreate, TUpdate>,
) {
  const { api, keys, moduleName, scope, events, activityLog } = ctx;
  return useOptimisticMutation<T, TCreate>({
    mutationFn: async (data) => {
      const result = await api.create(data).then((res) => res.data);
      if (events?.created) eventBus.emit(events.created, { [moduleName.slice(0, -1)]: result });
      eventBus.emit('entity:created', { module: moduleName });
      logActivity(activityLog, 'create', 'plus');
      return result;
    },
    queryKey: keys.list(),
    updateCache: (old, data) => [
      ...(old ?? []),
      {
        id: Date.now(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as unknown as T,
    ],
    onRecord: (_variables, result) =>
      recordCrudCommand({ scope, actionType: 'CREATE', entityId: result.id, newData: result }),
  });
}

function useStandardCreate<T extends { id: number }, TCreate, TUpdate = unknown>(
  ctx: CrudMutationContext<T, TCreate, TUpdate>,
) {
  const { api, keys, moduleName, scope, events, activityLog } = ctx;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: TCreate) => {
      const result = await api.create(data).then((res) => res.data);
      if (events?.created) eventBus.emit(events.created, { [moduleName.slice(0, -1)]: result });
      eventBus.emit('entity:created', { module: moduleName });
      logActivity(activityLog, 'create', 'plus');
      recordCrudCommand({ scope, actionType: 'CREATE', entityId: result.id, newData: result });
      return result;
    },
    // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.list() }),
  });
}

function useOptimisticUpdate<T extends { id: number }, TCreate = unknown, TUpdate = unknown>(
  ctx: CrudMutationContext<T, TCreate, TUpdate>,
) {
  const { api, keys, moduleName, scope, events } = ctx;
  return useOptimisticMutation<T, { id: number; data: TUpdate }>({
    mutationFn: async ({ id, data }) => {
      const result = await api.update(id, data).then((res) => res.data);
      if (events?.updated) eventBus.emit(events.updated, { [moduleName.slice(0, -1)]: result });
      return result;
    },
    queryKey: keys.list(),
    updateCache: (old, { id, data }) =>
      (old ?? []).map((item) =>
        item.id === id ? { ...item, ...data, updatedAt: new Date().toISOString() } : item,
      ),
    onRecord: ({ id }, result, snapshots) =>
      recordCrudCommand({
        scope,
        actionType: 'UPDATE',
        entityId: id,
        previousData: findInSnapshots(snapshots, id),
        newData: result,
      }),
  });
}

function useStandardUpdate<T extends { id: number }, TCreate = unknown, TUpdate = unknown>(
  ctx: CrudMutationContext<T, TCreate, TUpdate>,
) {
  const { api, keys, moduleName, scope, events } = ctx;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: TUpdate }) => {
      const previousData = findEntityInCache<T>(queryClient, keys, id);
      const result = await api.update(id, data).then((res) => res.data);
      if (events?.updated) eventBus.emit(events.updated, { [moduleName.slice(0, -1)]: result });
      recordCrudCommand({
        scope,
        actionType: 'UPDATE',
        entityId: id,
        previousData,
        newData: result,
      });
      return result;
    },
    // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.list() }),
  });
}

function useOptimisticDelete<T extends { id: number }, TCreate = unknown, TUpdate = unknown>(
  ctx: CrudMutationContext<T, TCreate, TUpdate>,
) {
  const { api, keys, scope, events, deleteErrorKey, activityLog, undoableDelete } = ctx;
  return useOptimisticMutation<T, number>({
    mutationFn: async (id) => {
      await api.delete(id);
      if (events?.deleted) eventBus.emit(events.deleted, { id });
      logActivity(activityLog, 'delete', 'trash-2');
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- optimistic-delete placeholder: useOptimisticMutation requires a TData return but DELETE yields void; the value is unused because updateCache removes the row by id, never reading this object
      return {} as T;
    },
    queryKey: keys.list(),
    updateCache: (old, id) => (old ?? []).filter((item) => item.id !== id),
    errorMessageKey: deleteErrorKey ?? 'common.deleteError',
    onRecord: (id, _result, snapshots) => {
      if (!undoableDelete) return; // terminal delete: no history command, no undo toast
      recordCrudCommand({
        scope,
        actionType: 'DELETE',
        entityId: id,
        previousData: findInSnapshots(snapshots, id),
      });
      toastDeletedUndoable(scope);
    },
  });
}

function useStandardDelete<T extends { id: number }, TCreate = unknown, TUpdate = unknown>(
  ctx: CrudMutationContext<T, TCreate, TUpdate>,
) {
  const { api, keys, scope, events, activityLog, undoableDelete } = ctx;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const previousData = findEntityInCache<T>(queryClient, keys, id);
      await api.delete(id);
      if (events?.deleted) eventBus.emit(events.deleted, { id });
      logActivity(activityLog, 'delete', 'trash-2');
      if (undoableDelete) {
        recordCrudCommand({ scope, actionType: 'DELETE', entityId: id, previousData });
        toastDeletedUndoable(scope);
      }
    },
    // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.list() }),
  });
}

// ─── Toggle hook builder ───

function useToggleField<T extends { id: number }, TCreate = unknown, TUpdate = unknown>(
  api: CrudModuleApi<T, TCreate, TUpdate>,
  keys: ReturnType<typeof createKeys>,
  field: string,
  activityLog?: ActivityLogConfig,
) {
  const queryClient = useQueryClient();
  const apiMethodName = `toggle${capitalize(field)}`;
  const apiFn = api[apiMethodName] as (...args: unknown[]) => Promise<unknown>;
  return useMutation({
    mutationFn: async (id: number) => {
      const result = await apiFn(id);
      logActivity(activityLog, apiMethodName, field === 'favorite' ? 'star' : 'pin');
      return result;
    },
    // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.list() }),
  });
}

// ─── Sub-resource hook builders ───

function useAddSubResource<T extends { id: number }, TCreate = unknown, TUpdate = unknown>(
  api: CrudModuleApi<T, TCreate, TUpdate>,
  keys: ReturnType<typeof createKeys>,
  methodName: string,
) {
  const queryClient = useQueryClient();
  const apiFn = api[methodName] as (...args: unknown[]) => Promise<unknown>;
  return useMutation({
    mutationFn: ({ parentId, data }: { parentId: number; data: unknown }) => apiFn(parentId, data),
    // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}

function useRemoveSubResource<T extends { id: number }, TCreate = unknown, TUpdate = unknown>(
  api: CrudModuleApi<T, TCreate, TUpdate>,
  keys: ReturnType<typeof createKeys>,
  methodName: string,
) {
  const queryClient = useQueryClient();
  const apiFn = api[methodName] as (...args: unknown[]) => Promise<unknown>;
  return useMutation({
    mutationFn: ({ parentId, subId }: { parentId: number; subId: number }) =>
      apiFn(parentId, subId),
    // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}

// ─── Hook-group builders ───
//
// Each builder owns one cohesive group of generated hooks. Keeping them as
// top-level functions (rather than closures inside createCrudHooks) keeps the
// factory itself flat — pure wiring — instead of a single oversized function.

/** List / detail / search query hooks. */
function createQueryHooks<T extends { id: number }, TCreate, TUpdate>(
  api: CrudModuleApi<T, TCreate, TUpdate>,
  keys: ReturnType<typeof createKeys>,
) {
  const useList = (params?: { collectionId?: number | null }) =>
    useQuery({
      queryKey: keys.list(params),
      queryFn: () => api.getAll(params).then((res) => res.data),
    });

  const useDetail = (id: number | null) =>
    useQuery({
      queryKey: keys.detail(id!),
      queryFn: () => api.getById(id!).then((res) => res.data),
      enabled: !!id,
    });

  const useSearch = (query: string) =>
    useQuery({
      queryKey: keys.search(query),
      queryFn: () => api.search(query).then((res) => res.data),
      enabled: query.length >= MIN_SEARCH_QUERY_LENGTH,
    });

  return { useList, useDetail, useSearch };
}

/**
 * All mutation hooks — create/update/delete (optimistic or standard per the flag)
 * plus restore/batchDelete (always standard invalidation, no optimistic variant).
 */
function buildMutationHooks<T extends { id: number }, TCreate, TUpdate>(
  ctx: CrudMutationContext<T, TCreate, TUpdate>,
  optimistic: boolean,
) {
  const { api, keys, scope, undoableDelete } = ctx;
  // No conditional hooks — each variant is its own function, selected up front.
  const useCreate = optimistic ? () => useOptimisticCreate(ctx) : () => useStandardCreate(ctx);

  const useUpdate = optimistic ? () => useOptimisticUpdate(ctx) : () => useStandardUpdate(ctx);

  const useDelete = optimistic ? () => useOptimisticDelete(ctx) : () => useStandardDelete(ctx);

  const useRestore = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (id: number) => api.restore(id).then((res) => res.data),
      // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
      onSettled: () => queryClient.invalidateQueries({ queryKey: keys.list() }),
    });
  };

  const useBatchDelete = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (ids: number[]) => {
        await api.batchDelete(ids);
        // Record each deletion as its own reversible command (AgDR-0197): DELETE
        // undo is id-based restore, so no per-row snapshot is needed. One "N items
        // deleted — Undo" toast reverses the whole batch (multi-step). The most
        // destructive bulk action was previously unrecoverable.
        if (undoableDelete && ids.length > 0) {
          for (const id of ids) {
            recordCrudCommand({ scope, actionType: 'DELETE', entityId: id });
          }
          toastDeletedUndoable(scope, ids.length);
        }
      },
      // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
      onSettled: () => queryClient.invalidateQueries({ queryKey: keys.list() }),
    });
  };

  // In-view edit channel (AgDR-LOCAL-0021 §3 / AgDR-0202): the unified onPatch
  // handler, ready-made from the module's optimistic useUpdate. TUpdate is known
  // here, so buildFieldPatch types with zero cast — a module wires in-cell editing
  // with `useFieldPatch: crud.useFieldPatch` instead of re-wrapping per page.
  const useFieldPatch = () => buildFieldPatch(useUpdate());

  return { useCreate, useUpdate, useDelete, useRestore, useBatchDelete, useFieldPatch };
}

/** useToggle{Field} hook per declared toggle field. */
function buildToggleHooks<T extends { id: number }, TCreate, TUpdate>(
  api: CrudModuleApi<T, TCreate, TUpdate>,
  keys: ReturnType<typeof createKeys>,
  toggles: string[],
  activityLog: ActivityLogConfig | undefined,
): Record<string, ToggleHook> {
  const toggleHooks: Record<string, ToggleHook> = {};
  for (const field of toggles) {
    const hookName = `useToggle${capitalize(field)}`;
    toggleHooks[hookName] = () => useToggleField(api, keys, field, activityLog); // eslint-disable-line react-hooks/rules-of-hooks -- dynamic hook name starts with "use"
  }
  return toggleHooks;
}

/** useAdd{Sub} / useRemove{Sub} hooks, added only when the api carries the method. */
function buildSubResourceHooks<T extends { id: number }, TCreate, TUpdate>(
  api: CrudModuleApi<T, TCreate, TUpdate>,
  keys: ReturnType<typeof createKeys>,
  subResources: string[],
): Record<string, () => unknown> {
  const subResourceHooks: Record<string, () => unknown> = {};
  for (const name of subResources) {
    const capitalName = capitalize(name);
    const addMethod = `add${capitalName}`;
    const removeMethod = `remove${capitalName}`;

    // api carries a string index signature (see CrudModuleApi) so optional
    // sub-resource methods can be probed by name without a cast.
    if (api[addMethod]) {
      subResourceHooks[`useAdd${capitalName}`] = () => useAddSubResource(api, keys, addMethod); // eslint-disable-line react-hooks/rules-of-hooks -- dynamic hook name starts with "use"
    }
    if (api[removeMethod]) {
      subResourceHooks[`useRemove${capitalName}`] = () =>
        useRemoveSubResource(api, keys, removeMethod); // eslint-disable-line react-hooks/rules-of-hooks -- dynamic hook name starts with "use"
    }
  }
  return subResourceHooks;
}

// ═══════════════════════════════════════════════════════════════════════════

/**
 * Creates a complete set of React Query hooks for a CRUD module.
 *
 * @example
 * const crud = createCrudHooks<Note, CreateNoteRequest, UpdateNoteRequest>(
 *   notesApi, 'notes', {
 *     optimistic: true,
 *     events: { created: 'notes:created', updated: 'notes:updated', deleted: 'notes:deleted' },
 *     deleteErrorKey: 'notes.deleteError',
 *     toggles: ['pin'],
 *   }
 * );
 * export const { keys: notesKeys, useList: useMyNotes, useDetail: useNoteDetail } = crud;
 */
export function createCrudHooks<T extends { id: number }, TCreate, TUpdate>(
  api: CrudModuleApi<T, TCreate, TUpdate>,
  moduleName: string,
  options: CrudHooksOptions = {},
) {
  const {
    optimistic = true,
    events,
    deleteErrorKey,
    toggles = [],
    subResources = [],
    moduleId,
    undoableDelete = true,
  } = options;
  // Auto-derive activity log from registry, or use explicit config if provided
  const activityLog = options.activityLog ?? deriveActivityLog(moduleId);

  const keys = createKeys(moduleName);

  // Canonical undo/redo scope = the registry module id (AgDR-0231 §2): the same
  // identifier Ctrl+Z and the history panel resolve from the active route, so a
  // recorded command is filed under the key they read. `moduleName` (the query-key
  // namespace, often the plural REST slug) is NOT a valid scope. Register the
  // module's command port under this scope so the resolver can replay through the
  // orval api (the single source of REST paths) instead of a drift-prone URL.
  const scope = moduleId ?? moduleName;
  registerModuleCommandPort(scope, api, moduleName);

  const mutationContext: CrudMutationContext<T, TCreate, TUpdate> = {
    api,
    keys,
    moduleName,
    scope,
    events,
    deleteErrorKey,
    activityLog,
    undoableDelete,
  };

  const base = {
    keys,
    ...createQueryHooks(api, keys),
    ...buildMutationHooks(mutationContext, optimistic),
    ...buildSubResourceHooks(api, keys, subResources),
  };

  // toggleHooks is keyed by `useToggle{Field}` at runtime; its string index
  // signature satisfies ToggleHooks' template-literal index, so consumers can
  // read e.g. crud.useTogglePin off the result without a cast.
  const result: typeof base & ToggleHooks = {
    ...base,
    ...buildToggleHooks(api, keys, toggles, activityLog),
  };
  return result;
}
