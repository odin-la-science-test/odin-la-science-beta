import {
  equipmentControllerBatchDelete,
  equipmentControllerCreate,
  equipmentControllerDelete,
  equipmentControllerFindAll,
  equipmentControllerFindById,
  equipmentControllerRestore,
  equipmentControllerSearch,
  equipmentControllerUpdate,
} from '@/api/generated/equipment/equipment';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { CreateEquipmentRequest, Equipment, UpdateEquipmentRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT API — backed by the orval-generated client (AgDR-0080)
//
// URLs and request/response types come from the truthful contract. The orval
// fns return the body directly (the mutator unwraps `res.data`); `orvalCrudApi`
// re-wraps them into the `{ data }` shape `createCrudHooks` consumes.
// ═══════════════════════════════════════════════════════════════════════════

export const equipmentApi = orvalCrudApi<Equipment, CreateEquipmentRequest, UpdateEquipmentRequest>(
  {
    getAll: () => equipmentControllerFindAll().then((r) => r.data),
    getById: (id) => equipmentControllerFindById(id),
    search: (query) => equipmentControllerSearch({ query }).then((r) => r.data),
    create: (data) => equipmentControllerCreate(data),
    update: (id, data) => equipmentControllerUpdate(id, data),
    delete: (id) => equipmentControllerDelete(id),
    restore: (id) => equipmentControllerRestore(id),
    batchDelete: (ids) => equipmentControllerBatchDelete({ ids }),
  },
);
