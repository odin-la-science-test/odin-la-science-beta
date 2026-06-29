import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CrudModuleApi } from '@/api/module-api-factory';
import { type ActivityLogConfig, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import { registerModuleCommandPort } from '@/lib/history/module-command-registry';
import { recordCrudCommand } from '@/lib/history/record-command';
import { toastDeletedUndoable } from '@/lib/history/undo-toast';

import { storageApi } from './api';
import type {
  CreateStorageLocationRequest,
  StorageLocation,
  UpdateStorageLocationRequest,
} from './types';

const AL: ActivityLogConfig = { translationPrefix: 'activity.storage', accentColor: HUGIN_PRIMARY };

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE HOOKS - Manual hooks (no optimistic cache; no batch UI).
//
// Each mutation records a reversible command into the AgDR-0197 undo/redo log
// (#292) under the canonical module scope 'storage' (the registry id — AgDR-0231
// §2: the key Ctrl+Z and the panel resolve from the active route), NOT the REST
// slug. previous state for UPDATE/DELETE is snapshotted from the list cache before
// the write. Because these hooks bypass the createCrudHooks factory, this module
// registers its command port by hand so the resolver replays through the orval
// api (PATCH :id/restore / DELETE / PUT, #243), keyed on the same scope.
// ═══════════════════════════════════════════════════════════════════════════

/** Canonical undo/redo scope = the registry module id. */
const STORAGE_SCOPE = 'storage';
/** TanStack query-key root + the REST slug behind the orval api. */
const QUERY_KEY_ROOT = 'storage-locations';

// Bespoke module: register the command port by hand (the factory does this for
// the 26 generated modules). The cast is the same adapter-boundary erasure the
// registry applies internally — storageApi is structurally the replay surface.
registerModuleCommandPort(
  STORAGE_SCOPE,
  storageApi as unknown as CrudModuleApi<StorageLocation, unknown, unknown>,
  QUERY_KEY_ROOT,
);

const keys = {
  all: ['storage-locations'] as const,
  detail: (id: number) => ['storage-locations', id] as const,
  search: (q: string) => ['storage-locations', 'search', q] as const,
};

export const storageKeys = keys;

export function useMyLocations() {
  return useQuery({
    queryKey: keys.all,
    queryFn: () => storageApi.getAll().then((r) => r.data),
  });
}

export function useLocationDetail(id: number) {
  return useQuery({
    queryKey: keys.detail(id),
    queryFn: () => storageApi.getById(id).then((r) => r.data),
    enabled: id > 0,
  });
}

export function useSearchLocations(query: string) {
  return useQuery({
    queryKey: keys.search(query),
    queryFn: () => storageApi.search(query).then((r) => r.data),
    enabled: query.length >= 2,
  });
}

/** The current entity from the list cache — the undo payload for UPDATE/DELETE. */
function snapshot(qc: ReturnType<typeof useQueryClient>, id: number): StorageLocation | undefined {
  return qc.getQueryData<StorageLocation[]>(keys.all)?.find((l) => l.id === id);
}

export function useCreateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateStorageLocationRequest) => {
      const result = await storageApi.create(data).then((r) => r.data);
      logActivity(AL, 'create', 'plus');
      recordCrudCommand({
        scope: STORAGE_SCOPE,
        actionType: 'CREATE',
        entityId: result.id,
        newData: result,
      });
      return result;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useUpdateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateStorageLocationRequest }) => {
      const previousData = snapshot(qc, id);
      const result = await storageApi.update(id, data).then((r) => r.data);
      recordCrudCommand({
        scope: STORAGE_SCOPE,
        actionType: 'UPDATE',
        entityId: id,
        previousData,
        newData: result,
      });
      return result;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useDeleteLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const previousData = snapshot(qc, id);
      await storageApi.delete(id);
      logActivity(AL, 'delete', 'trash-2');
      recordCrudCommand({
        scope: STORAGE_SCOPE,
        actionType: 'DELETE',
        entityId: id,
        previousData,
      });
      toastDeletedUndoable(STORAGE_SCOPE);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}
