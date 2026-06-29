import {
  cellCountControllerBatchDelete,
  cellCountControllerCreate,
  cellCountControllerDelete,
  cellCountControllerFindAll,
  cellCountControllerFindById,
  cellCountControllerRestore,
  cellCountControllerSearch,
  cellCountControllerUpdate,
} from '@/api/generated/cell-counts/cell-counts';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { CellCount, CreateCellCountRequest, UpdateCellCountRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL COUNT API — backed by the orval-generated client (AgDR-0080)
//
// URLs and request/response types come from the truthful contract. The orval
// fns return the body directly (the mutator unwraps `res.data`); `orvalCrudApi`
// re-wraps them into the `{ data }` shape `createCrudHooks` consumes.
// `DELETE /<resource>/batch` takes a BatchIdsDto body (AgDR-LOCAL-0032).
// ═══════════════════════════════════════════════════════════════════════════

export const cellCountApi = orvalCrudApi<CellCount, CreateCellCountRequest, UpdateCellCountRequest>(
  {
    getAll: () => cellCountControllerFindAll().then((r) => r.data),
    getById: (id) => cellCountControllerFindById(id),
    search: (query) => cellCountControllerSearch({ query }).then((r) => r.data),
    create: (data) => cellCountControllerCreate(data),
    update: (id, data) => cellCountControllerUpdate(id, data),
    delete: (id) => cellCountControllerDelete(id),
    restore: (id) => cellCountControllerRestore(id),
    batchDelete: (ids) => cellCountControllerBatchDelete({ ids }),
  },
);
