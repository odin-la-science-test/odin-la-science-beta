import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { cellCountApi } from './api';
import type { CellCount, CreateCellCountRequest, UpdateCellCountRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL COUNT HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<CellCount, CreateCellCountRequest, UpdateCellCountRequest>(
  cellCountApi,
  'cell-counts',
  {
    optimistic: true,
    events: {
      created: 'cellcount:created',
      updated: 'cellcount:updated',
      deleted: 'cellcount:deleted',
    },
    deleteErrorKey: 'cellCount.deleteError',
    moduleId: 'cell-count',
  },
);

export const cellCountKeys = crud.keys;
export const useMyCounts = crud.useList;
export const useCountDetail = crud.useDetail;
export const useSearchCounts = crud.useSearch;
export const useCreateCount = crud.useCreate;
export const useUpdateCount = crud.useUpdate;
export const useDeleteCount = crud.useDelete;
export const useRestoreCount = crud.useRestore;
export const useBatchDeleteCounts = crud.useBatchDelete;
