import {
  inventoryControllerBatchDelete,
  inventoryControllerCreate,
  inventoryControllerDelete,
  inventoryControllerFindAll,
  inventoryControllerFindById,
  inventoryControllerRestore,
  inventoryControllerSearch,
  inventoryControllerUpdate,
} from '@/api/generated/inventory/inventory';
import { orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateInventoryItemRequest,
  InventoryItem,
  UpdateInventoryItemRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// INVENTORY API — backed by the orval-generated client (AgDR-0080)
//
// URLs and request/response types come from the truthful contract. The orval
// fns return the body directly (the mutator unwraps `res.data`); `orvalCrudApi`
// re-wraps them into the `{ data }` shape `createCrudHooks` consumes.
// ═══════════════════════════════════════════════════════════════════════════

export const inventoryApi = orvalCrudApi<
  InventoryItem,
  CreateInventoryItemRequest,
  UpdateInventoryItemRequest
>({
  getAll: () => inventoryControllerFindAll().then((r) => r.data),
  getById: (id) => inventoryControllerFindById(id),
  search: (query) => inventoryControllerSearch({ query }).then((r) => r.data),
  create: (data) => inventoryControllerCreate(data),
  update: (id, data) => inventoryControllerUpdate(id, data),
  delete: (id) => inventoryControllerDelete(id),
  restore: (id) => inventoryControllerRestore(id),
  batchDelete: (ids) => inventoryControllerBatchDelete({ ids }),
});
