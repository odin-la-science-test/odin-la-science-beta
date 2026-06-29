import {
  sopControllerBatchDelete,
  sopControllerCreate,
  sopControllerDelete,
  sopControllerFindAll,
  sopControllerFindById,
  sopControllerRestore,
  sopControllerSearch,
  sopControllerUpdate,
} from '@/api/generated/sop/sop';
import { orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateStandardProcedureRequest,
  StandardProcedure,
  UpdateStandardProcedureRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SOP API — backed by the orval-generated client (AgDR-0080)
//
// The SOP-specific `updateStatus`/`approve` endpoints exist in the contract but
// are not yet consumed by the front (left for a future SOP-workflow pass).
// ═══════════════════════════════════════════════════════════════════════════

export const sopApi = orvalCrudApi<
  StandardProcedure,
  CreateStandardProcedureRequest,
  UpdateStandardProcedureRequest
>({
  getAll: () => sopControllerFindAll().then((r) => r.data),
  getById: (id) => sopControllerFindById(id),
  search: (query) => sopControllerSearch({ query }).then((r) => r.data),
  create: (data) => sopControllerCreate(data),
  update: (id, data) => sopControllerUpdate(id, data),
  delete: (id) => sopControllerDelete(id),
  restore: (id) => sopControllerRestore(id),
  batchDelete: (ids) => sopControllerBatchDelete({ ids }),
});
