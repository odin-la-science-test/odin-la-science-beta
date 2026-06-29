import {
  referenceControllerBatchDelete,
  referenceControllerCreate,
  referenceControllerDelete,
  referenceControllerFindAll,
  referenceControllerFindById,
  referenceControllerRestore,
  referenceControllerSearch,
  referenceControllerUpdate,
} from '@/api/generated/bibliographic-references/bibliographic-references';
import {
  referenceCollectionsControllerAddItem,
  referenceCollectionsControllerCreate,
  referenceCollectionsControllerDelete,
  referenceCollectionsControllerFindAll,
  referenceCollectionsControllerFindById,
  referenceCollectionsControllerGetItems,
  referenceCollectionsControllerRemoveItem,
  referenceCollectionsControllerSearch,
  referenceCollectionsControllerUpdate,
} from '@/api/generated/reference-collections/reference-collections';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateReferenceCollectionRequest,
  CreateReferenceRequest,
  Reference,
  ReferenceCollection,
  UpdateReferenceCollectionRequest,
  UpdateReferenceRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCES API — backed by the orval-generated client (AgDR-0080)
// ═══════════════════════════════════════════════════════════════════════════

export const referencesApi = orvalCrudApi<
  Reference,
  CreateReferenceRequest,
  UpdateReferenceRequest
>({
  getAll: () => referenceControllerFindAll().then((r) => r.data),
  getById: (id) => referenceControllerFindById(id),
  search: (query) => referenceControllerSearch({ query }).then((r) => r.data),
  create: (data) => referenceControllerCreate(data),
  update: (id, data) => referenceControllerUpdate(id, data),
  delete: (id) => referenceControllerDelete(id),
  restore: (id) => referenceControllerRestore(id),
  batchDelete: (ids) => referenceControllerBatchDelete({ ids }),
});

// ─── Collections API (sub-resource, outside the CRUD factory) ───

export const referenceCollectionsApi = {
  getAll: (): Promise<ApiResult<ReferenceCollection[]>> =>
    referenceCollectionsControllerFindAll().then((r) => ({ data: r.data })),

  getById: (id: number): Promise<ApiResult<ReferenceCollection>> =>
    referenceCollectionsControllerFindById(id).then((data) => ({ data })),

  create: (data: CreateReferenceCollectionRequest): Promise<ApiResult<ReferenceCollection>> =>
    referenceCollectionsControllerCreate(data).then((col) => ({ data: col })),

  update: (
    id: number,
    data: UpdateReferenceCollectionRequest,
  ): Promise<ApiResult<ReferenceCollection>> =>
    referenceCollectionsControllerUpdate(id, data).then((col) => ({ data: col })),

  delete: (id: number) => referenceCollectionsControllerDelete(id),

  search: (query: string): Promise<ApiResult<ReferenceCollection[]>> =>
    referenceCollectionsControllerSearch({ query }).then((r) => ({ data: r.data })),

  addItem: (collectionId: number, referenceId: number) =>
    referenceCollectionsControllerAddItem(collectionId, referenceId),

  removeItem: (collectionId: number, referenceId: number) =>
    referenceCollectionsControllerRemoveItem(collectionId, referenceId),

  getItems: (collectionId: number): Promise<ApiResult<Reference[]>> =>
    referenceCollectionsControllerGetItems(collectionId).then((r) => ({ data: r.data })),
};
