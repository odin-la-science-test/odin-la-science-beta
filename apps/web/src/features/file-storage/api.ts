// ═══════════════════════════════════════════════════════════════════════════
// FILE STORAGE API — File storage module
//
// JSON reads/writes (list/detail/search/update/delete/stats) go through the orval
// client (AgDR-0080). upload is multipart (file content) and the download is
// binary → those stay on the fetch client / URL builder.
// ═══════════════════════════════════════════════════════════════════════════

import {
  fileStorageControllerDelete,
  fileStorageControllerFindAll,
  fileStorageControllerFindById,
  fileStorageControllerGetStorageStats,
  fileStorageControllerRestore,
  fileStorageControllerSearch,
  fileStorageControllerUpdate,
} from '@/api/generated/files/files';
import api from '@/api/http';
import type { ApiResult } from '@/api/module-api-factory';

import type { StorageStats, StoredFile, UpdateStoredFileRequest } from './types';

export const fileStorageApi = {
  getMyFiles: (path?: string): Promise<ApiResult<StoredFile[]>> =>
    fileStorageControllerFindAll(path ? { path } : undefined).then((r) => ({ data: r.data })),

  getById: (id: number): Promise<ApiResult<StoredFile>> =>
    fileStorageControllerFindById(id).then((data) => ({ data })),

  search: (query: string): Promise<ApiResult<StoredFile[]>> =>
    fileStorageControllerSearch({ query }).then((r) => ({ data: r.data })),

  update: (id: number, data: UpdateStoredFileRequest): Promise<ApiResult<StoredFile>> =>
    fileStorageControllerUpdate(id, data).then((file) => ({ data: file })),

  delete: (id: number) => fileStorageControllerDelete(id),

  // restore = undo a soft-delete; backs the undo/redo command resolver (AgDR-0197).
  // The backend soft-deletes (deletedAt) and reclaims objects only on the GDPR
  // erasure cascade, never on soft delete — so a restored file is fully intact.
  restore: (id: number): Promise<ApiResult<StoredFile>> =>
    fileStorageControllerRestore(id).then((file) => ({ data: file })),

  getStorageStats: (): Promise<ApiResult<StorageStats>> =>
    fileStorageControllerGetStorageStats().then((data) => ({ data })),

  // ─── Multipart / binary (fetch) ───

  upload: (file: File, name: string, path?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<StoredFile>('/files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params: { name, ...(path ? { path } : {}) },
    });
  },

  getDownloadUrl: (id: number) => `/api/v1/files/${id}/download`,
};
