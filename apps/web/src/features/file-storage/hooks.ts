import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CrudModuleApi } from '@/api/module-api-factory';
import { type ActivityLogConfig, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import { registerModuleCommandPort } from '@/lib/history/module-command-registry';
import { recordCrudCommand } from '@/lib/history/record-command';
import { toastDeletedUndoable } from '@/lib/history/undo-toast';

import { fileStorageApi } from './api';
import type { StoredFile, UpdateStoredFileRequest } from './types';

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.fileStorage',
  accentColor: HUGIN_PRIMARY,
};

// ═══════════════════════════════════════════════════════════════════════════
// FILE STORAGE HOOKS - Manual hooks (upload is multipart, not standard CRUD)
//
// Bespoke (no createCrudHooks factory), so register the command port by hand so a
// deleted file is undoable (AgDR-0197): the backend soft-deletes + exposes
// restore, and reclaims the object only on the GDPR cascade. Scope = the registry
// id 'file-storage' (= the query-key root), the key Ctrl+Z / the panel resolve.
// ═══════════════════════════════════════════════════════════════════════════

/** Canonical undo/redo scope + query-key root = the registry module id. */
const FILE_STORAGE_SCOPE = 'file-storage';

registerModuleCommandPort(
  FILE_STORAGE_SCOPE,
  fileStorageApi as unknown as CrudModuleApi<StoredFile, unknown, unknown>,
  FILE_STORAGE_SCOPE,
);

export const fileStorageKeys = {
  all: ['file-storage'] as const,
  list: (path?: string) => [...fileStorageKeys.all, 'list', path] as const,
  detail: (id: number) => [...fileStorageKeys.all, 'detail', id] as const,
  search: (query: string) => [...fileStorageKeys.all, 'search', query] as const,
  stats: () => [...fileStorageKeys.all, 'storage-stats'] as const,
};

export function useStorageStats() {
  return useQuery({
    queryKey: fileStorageKeys.stats(),
    queryFn: () => fileStorageApi.getStorageStats().then((r) => r.data),
  });
}

export function useMyFiles(params?: { path?: string; collectionId?: number | null }) {
  const path = params?.path;
  return useQuery({
    queryKey: fileStorageKeys.list(path),
    queryFn: () => fileStorageApi.getMyFiles(path).then((r) => r.data),
  });
}

export function useFileDetail(id: number) {
  return useQuery({
    queryKey: fileStorageKeys.detail(id),
    queryFn: () => fileStorageApi.getById(id).then((r) => r.data),
    enabled: id > 0,
  });
}

export function useSearchFiles() {
  const queryClient = useQueryClient();
  return {
    search: (query: string) =>
      queryClient.fetchQuery({
        queryKey: fileStorageKeys.search(query),
        queryFn: () => fileStorageApi.search(query).then((r) => r.data),
      }),
  };
}

export function useSearchFilesQuery(query: string) {
  return useQuery({
    queryKey: fileStorageKeys.search(query),
    queryFn: () => fileStorageApi.search(query).then((r) => r.data),
    enabled: query.length > 0,
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, name, path }: { file: File; name: string; path?: string }) => {
      const result = await fileStorageApi.upload(file, name, path).then((r) => r.data);
      logActivity(AL, 'create', 'plus');
      return result;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: fileStorageKeys.all }),
        queryClient.invalidateQueries({ queryKey: fileStorageKeys.stats() }),
      ]),
  });
}

export function useUpdateFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateStoredFileRequest }) => {
      const result = await fileStorageApi.update(id, data).then((r) => r.data);
      logActivity(AL, 'update', 'pencil');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: fileStorageKeys.all }),
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await fileStorageApi.delete(id);
      logActivity(AL, 'delete', 'trash-2');
      // Reversible (AgDR-0197): record the delete + surface the undo affordance.
      recordCrudCommand({ scope: FILE_STORAGE_SCOPE, actionType: 'DELETE', entityId: id });
      toastDeletedUndoable(FILE_STORAGE_SCOPE);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: fileStorageKeys.all }),
  });
}
