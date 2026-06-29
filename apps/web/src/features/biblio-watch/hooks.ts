import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { watchAlertApi } from './api';
import type { CreateWatchAlertRequest, UpdateWatchAlertRequest, WatchAlert } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BIBLIO WATCH HOOKS - CRUD hooks for watch alerts
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<WatchAlert, CreateWatchAlertRequest, UpdateWatchAlertRequest>(
  watchAlertApi,
  'watch-alerts',
  {
    optimistic: true,
    events: {
      created: 'watch-alerts:created',
      updated: 'watch-alerts:updated',
      deleted: 'watch-alerts:deleted',
    },
    deleteErrorKey: 'biblioWatch.deleteError',
    moduleId: 'biblio-watch',
  },
);

export const watchAlertKeys = crud.keys;
export const useMyWatchAlerts = crud.useList;
export const useWatchAlertDetail = crud.useDetail;
export const useSearchWatchAlerts = crud.useSearch;
export const useCreateWatchAlert = crud.useCreate;
export const useUpdateWatchAlert = crud.useUpdate;
export const useDeleteWatchAlert = crud.useDelete;
export const useRestoreWatchAlert = crud.useRestore;
export const useBatchDeleteWatchAlerts = crud.useBatchDelete;
