import { inventoryControllerFindAll } from '@/api/generated/inventory/inventory';
import {
  notebookControllerAddMaterialUsage,
  notebookControllerBatchDelete,
  notebookControllerCreate,
  notebookControllerCreateBlock,
  notebookControllerCreateEntry,
  notebookControllerCreateLink,
  notebookControllerDelete,
  notebookControllerDeleteBlock,
  notebookControllerDeleteEntry,
  notebookControllerDeleteLink,
  notebookControllerDeleteMaterialUsage,
  notebookControllerFindAll,
  notebookControllerFindAllEntries,
  notebookControllerFindById,
  notebookControllerFindEntryById,
  notebookControllerFindReviewQueue,
  notebookControllerGetCanvas,
  notebookControllerRestore,
  notebookControllerRestoreEntry,
  notebookControllerSearch,
  notebookControllerUpdate,
  notebookControllerUpdateBlock,
  notebookControllerUpdateEntry,
} from '@/api/generated/lab-notebooks/lab-notebooks';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateBlockLinkRequest,
  CreateBlockRequest,
  CreateMaterialUsageRequest,
  CreateNotebookEntryRequest,
  CreateNotebookRequest,
  InventoryItem,
  Notebook,
  NotebookBlock,
  NotebookCanvas,
  NotebookEntry,
  UpdateBlockRequest,
  UpdateNotebookEntryRequest,
  UpdateNotebookRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK API — backed by the orval-generated client (AgDR-0080)
//
// No `batchDelete`: the backend exposes no `DELETE /notebooks/batch` route.
// Entries are a sub-resource (list/get/create/update/delete/restore); no
// entries/search route exists (that FE method was a phantom).
// ═══════════════════════════════════════════════════════════════════════════

export const notebookApi = orvalCrudApi<Notebook, CreateNotebookRequest, UpdateNotebookRequest>({
  getAll: () => notebookControllerFindAll().then((r) => r.data),
  getById: (id) => notebookControllerFindById(id),
  search: (query) => notebookControllerSearch({ query }).then((r) => r.data),
  create: (data) => notebookControllerCreate(data),
  update: (id, data) => notebookControllerUpdate(id, data),
  delete: (id) => notebookControllerDelete(id),
  restore: (id) => notebookControllerRestore(id),
  batchDelete: (ids) => notebookControllerBatchDelete({ ids }),
});

export const notebookEntryApi = {
  getAll: (notebookId: number): Promise<ApiResult<NotebookEntry[]>> =>
    notebookControllerFindAllEntries(notebookId).then((r) => ({ data: r.data })),

  // Cross-notebook "to sign" inbox (#482): entries across the org awaiting a
  // signature action by the current user.
  reviewQueue: (): Promise<ApiResult<NotebookEntry[]>> =>
    notebookControllerFindReviewQueue().then((r) => ({ data: r.data })),

  getById: (notebookId: number, entryId: number): Promise<ApiResult<NotebookEntry>> =>
    notebookControllerFindEntryById(notebookId, entryId).then((data) => ({ data })),

  create: (
    notebookId: number,
    data: CreateNotebookEntryRequest,
  ): Promise<ApiResult<NotebookEntry>> =>
    notebookControllerCreateEntry(notebookId, data).then((entry) => ({ data: entry })),

  update: (
    notebookId: number,
    entryId: number,
    data: UpdateNotebookEntryRequest,
  ): Promise<ApiResult<NotebookEntry>> =>
    notebookControllerUpdateEntry(notebookId, entryId, data).then((entry) => ({ data: entry })),

  delete: (notebookId: number, entryId: number) =>
    notebookControllerDeleteEntry(notebookId, entryId),

  restore: (notebookId: number, entryId: number): Promise<ApiResult<NotebookEntry>> =>
    notebookControllerRestoreEntry(notebookId, entryId).then((entry) => ({ data: entry })),
};

// --- Canvas (blocks + links + material usage) ---

export const canvasApi = {
  get: (notebookId: number, entryId: number): Promise<NotebookCanvas> =>
    notebookControllerGetCanvas(notebookId, entryId),

  createBlock: (
    notebookId: number,
    entryId: number,
    data: CreateBlockRequest,
  ): Promise<NotebookBlock> => notebookControllerCreateBlock(notebookId, entryId, data),

  updateBlock: (
    notebookId: number,
    entryId: number,
    blockId: number,
    data: UpdateBlockRequest,
  ): Promise<NotebookBlock> =>
    notebookControllerUpdateBlock(notebookId, entryId, blockId, data),

  deleteBlock: (notebookId: number, entryId: number, blockId: number) =>
    notebookControllerDeleteBlock(notebookId, entryId, blockId),

  createLink: (notebookId: number, entryId: number, data: CreateBlockLinkRequest) =>
    notebookControllerCreateLink(notebookId, entryId, data),

  deleteLink: (notebookId: number, entryId: number, linkId: number) =>
    notebookControllerDeleteLink(notebookId, entryId, linkId),

  addMaterial: (
    notebookId: number,
    entryId: number,
    blockId: number,
    data: CreateMaterialUsageRequest,
  ): Promise<NotebookBlock> =>
    notebookControllerAddMaterialUsage(notebookId, entryId, blockId, data),

  deleteMaterial: (
    notebookId: number,
    entryId: number,
    blockId: number,
    usageId: number,
  ): Promise<NotebookBlock> =>
    notebookControllerDeleteMaterialUsage(notebookId, entryId, blockId, usageId),
};

// Inventory list, reused by the MATERIAL block picker (inventory module stays
// registered even though it is hidden from the hub during the refonte).
export const inventoryPickApi = {
  list: (): Promise<ApiResult<InventoryItem[]>> =>
    inventoryControllerFindAll().then((r) => ({ data: r.data })),
};
