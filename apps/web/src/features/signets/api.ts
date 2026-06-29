import {
  signetControllerAddItem,
  signetControllerCreate,
  signetControllerDelete,
  signetControllerFindAll,
  signetControllerFindById,
  signetControllerRemoveItem,
  signetControllerRestore,
  signetControllerSearch,
  signetControllerUpdate,
} from '@/api/generated/signets/signets';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  AddItemRequest,
  CreateSignetRequest,
  Signet,
  SignetItem,
  UpdateSignetRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNETS API — backed by the orval-generated client (AgDR-0080)
//
// No `batchDelete` and no `duplicate`: the backend exposes neither route.
// Items add/remove are custom (outside the CRUD factory).
// ═══════════════════════════════════════════════════════════════════════════

export const signetsApi = orvalCrudApi<Signet, CreateSignetRequest, UpdateSignetRequest>({
  getAll: () => signetControllerFindAll().then((r) => r.data),
  getById: (id) => signetControllerFindById(id),
  search: (query) => signetControllerSearch({ query }).then((r) => r.data),
  create: (data) => signetControllerCreate(data),
  update: (id, data) => signetControllerUpdate(id, data),
  delete: (id) => signetControllerDelete(id),
  restore: (id) => signetControllerRestore(id),
});

/** Add an item to a signet (sub-resource, outside the factory). */
export const addSignetItems = (
  signetId: number,
  data: AddItemRequest,
): Promise<ApiResult<SignetItem>> =>
  signetControllerAddItem(signetId, data).then((d) => ({ data: d }));

/** Remove an item from a signet. */
export const removeSignetItem = (signetId: number, itemId: number) =>
  signetControllerRemoveItem(signetId, itemId);
