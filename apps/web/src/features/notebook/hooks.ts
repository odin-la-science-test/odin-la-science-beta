import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { notebookApi, notebookEntryApi } from './api';
import type {
  CreateNotebookEntryRequest,
  CreateNotebookRequest,
  Notebook,
  UpdateNotebookEntryRequest,
  UpdateNotebookRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK HOOKS - CRUD hooks for notebooks + manual hooks for entries
// ═══════════════════════════════════════════════════════════════════════════

// ─── Notebooks (via factory) ───

const crud = createCrudHooks<Notebook, CreateNotebookRequest, UpdateNotebookRequest>(
  notebookApi,
  'notebooks',
  {
    optimistic: true,
    events: {
      created: 'notebooks:created',
      updated: 'notebooks:updated',
      deleted: 'notebooks:deleted',
    },
    deleteErrorKey: 'notebook.deleteError',
    moduleId: 'notebook',
  },
);

export const notebookKeys = crud.keys;
export const useMyNotebooks = crud.useList;
export const useNotebookDetail = crud.useDetail;
export const useSearchNotebooks = crud.useSearch;
export const useCreateNotebook = crud.useCreate;
export const useUpdateNotebook = crud.useUpdate;
export const useDeleteNotebook = crud.useDelete;
export const useRestoreNotebook = crud.useRestore;
export const useBatchDeleteNotebooks = crud.useBatchDelete;

// ─── Entries (manual hooks scoped to notebookId) ───

export const entryKeys = {
  all: (notebookId: number) => ['notebook-entries', notebookId] as const,
};

// Cross-notebook "to sign" inbox (#482) — its own query key so any entry status
// change can invalidate it (see useUpdateEntry).
export const reviewQueueKey = ['notebook-review-queue'] as const;

export const useNotebookEntries = (notebookId: number) =>
  useQuery({
    queryKey: entryKeys.all(notebookId),
    queryFn: () => notebookEntryApi.getAll(notebookId).then((res) => res.data),
    enabled: !!notebookId,
  });

export const useReviewQueue = () =>
  useQuery({
    queryKey: reviewQueueKey,
    queryFn: () => notebookEntryApi.reviewQueue().then((res) => res.data),
  });

// No entry search: the backend exposes no `/notebooks/{id}/entries/search` route.

export function useCreateEntry(notebookId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateNotebookEntryRequest) =>
      notebookEntryApi.create(notebookId, data).then((res) => res.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: entryKeys.all(notebookId) }),
        qc.invalidateQueries({ queryKey: notebookKeys.all }),
      ]),
  });
}

export function useUpdateEntry(notebookId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, data }: { entryId: number; data: UpdateNotebookEntryRequest }) =>
      notebookEntryApi.update(notebookId, entryId, data).then((res) => res.data),
    // A status change (submit / sign / counter-sign) moves the entry in or out of
    // the cross-notebook review queue, so invalidate that too (#482).
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: entryKeys.all(notebookId) }),
        qc.invalidateQueries({ queryKey: reviewQueueKey }),
      ]),
  });
}

export function useDeleteEntry(notebookId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entryId: number) => notebookEntryApi.delete(notebookId, entryId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: entryKeys.all(notebookId) }),
        qc.invalidateQueries({ queryKey: notebookKeys.all }),
      ]),
  });
}
