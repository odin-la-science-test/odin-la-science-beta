// ═══════════════════════════════════════════════════════════════════════════
// QUICKSHARE API — Instant sharing
//
// JSON reads/writes (list/search/detail/by-code/delete/create-text) go through
// the orval-generated client (AgDR-0080), wrapped into the `{ data }` shape the
// hook factory consumes. File creation is multipart and the downloads are binary
// (blob) → those stay on the fetch client. quickshare has no generic create/update
// (creation is type-specific) and no restore endpoint, so the CRUD api omits them.
// ═══════════════════════════════════════════════════════════════════════════

import {
  quickShareControllerCreateTextShare,
  quickShareControllerDelete,
  quickShareControllerFindAll,
  quickShareControllerFindById,
  quickShareControllerFindByShareCode,
  quickShareControllerSearch,
} from '@/api/generated/quick-share/quick-share';
import api from '@/api/http';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type { CreateFileShareParams, CreateTextShareRequest, SharedItem } from './types';

export const quickShareApi = orvalCrudApi<
  SharedItem,
  CreateTextShareRequest,
  CreateTextShareRequest
>({
  getAll: () => quickShareControllerFindAll().then((r) => r.data),
  getById: (id) => quickShareControllerFindById(id),
  search: (query) => quickShareControllerSearch({ query }).then((r) => r.data),
  delete: (id) => quickShareControllerDelete(id),
});

// ─── Custom endpoints not covered by the CRUD factory ───

/** Create a text share (JSON) */
export const createTextShare = (data: CreateTextShareRequest): Promise<ApiResult<SharedItem>> =>
  quickShareControllerCreateTextShare(data).then((item) => ({ data: item }));

/** Access a share by its code (public) */
export const getByShareCode = (code: string): Promise<ApiResult<SharedItem>> =>
  quickShareControllerFindByShareCode(code).then((item) => ({ data: item }));

// ─── Multipart / binary (fetch) ───

/** Create a file share (multipart) */
export const createFileShare = (params: CreateFileShareParams) => {
  const formData = new FormData();
  for (const file of params.files) {
    formData.append('files', file);
  }
  if (params.title) formData.append('title', params.title);
  if (params.maxDownloads != null) formData.append('maxDownloads', params.maxDownloads.toString());
  if (params.expiresAt) formData.append('expiresAt', params.expiresAt);
  if (params.recipientEmail) formData.append('recipientEmail', params.recipientEmail);
  return api.post<SharedItem>('/quickshare/file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

/** Download a specific file from a share */
export const downloadFile = (code: string, fileId: number) =>
  api.get<Blob>(`/quickshare/d/${code}/files/${fileId}/download`, { responseType: 'blob' });

/** Download all files as ZIP */
export const downloadAll = (code: string) =>
  api.get<Blob>(`/quickshare/d/${code}/download-all`, { responseType: 'blob' });
