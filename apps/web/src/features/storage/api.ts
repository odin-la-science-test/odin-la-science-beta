import {
  storageLocationControllerCreate,
  storageLocationControllerDelete,
  storageLocationControllerFindAll,
  storageLocationControllerFindById,
  storageLocationControllerRestore,
  storageLocationControllerSearch,
  storageLocationControllerUpdate,
} from '@/api/generated/storage-locations/storage-locations';
import type { ApiResult } from '@/api/module-api-factory';

import type {
  CreateStorageLocationRequest,
  StorageLocation,
  UpdateStorageLocationRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE API — backed by the orval-generated client (AgDR-0080)
//
// Manual `{ data }`-shaped wrappers (no restore, no batch delete) so the hooks
// keep their `.then((r) => r.data)` unwrap. fullPath is computed server-side.
// ═══════════════════════════════════════════════════════════════════════════

export const storageApi = {
  getAll: (): Promise<ApiResult<StorageLocation[]>> =>
    storageLocationControllerFindAll().then((r) => ({ data: r.data })),

  getById: (id: number): Promise<ApiResult<StorageLocation>> =>
    storageLocationControllerFindById(id).then((data) => ({ data })),

  search: (query: string): Promise<ApiResult<StorageLocation[]>> =>
    storageLocationControllerSearch({ query }).then((r) => ({ data: r.data })),

  create: (data: CreateStorageLocationRequest): Promise<ApiResult<StorageLocation>> =>
    storageLocationControllerCreate(data).then((d) => ({ data: d })),

  update: (id: number, data: UpdateStorageLocationRequest): Promise<ApiResult<StorageLocation>> =>
    storageLocationControllerUpdate(id, data).then((d) => ({ data: d })),

  delete: (id: number) => storageLocationControllerDelete(id),

  // restore = undo a soft-delete; consumed by the undo/redo command resolver
  // (AgDR-0197) through this module's command port — the backend exposes
  // PATCH /storage-locations/:id/restore (#243).
  restore: (id: number): Promise<ApiResult<StorageLocation>> =>
    storageLocationControllerRestore(id).then((data) => ({ data })),
};
