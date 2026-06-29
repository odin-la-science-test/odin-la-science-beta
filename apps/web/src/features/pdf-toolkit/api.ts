// ═══════════════════════════════════════════════════════════════════════════
// PDF TOOLKIT API — owned PDF document library (AgDR-LOCAL-0047)
//
// JSON reads/writes (list/detail/update/delete/merge/split) go through the orval
// client (AgDR-0080). upload is multipart (file content) → fetch client; download
// is binary → URL builder.
// ═══════════════════════════════════════════════════════════════════════════

import {
  pdfToolkitControllerDelete,
  pdfToolkitControllerFindAll,
  pdfToolkitControllerFindById,
  pdfToolkitControllerMerge,
  pdfToolkitControllerSplit,
  pdfToolkitControllerUpdate,
} from '@/api/generated/pdf-toolkit/pdf-toolkit';
import api from '@/api/http';
import type { ApiResult } from '@/api/module-api-factory';

import type {
  MergePdfRequest,
  PdfDocument,
  SplitPdfRequest,
  UpdatePdfDocumentRequest,
} from './types';

export const pdfToolkitApi = {
  getMyDocuments: (): Promise<ApiResult<PdfDocument[]>> =>
    pdfToolkitControllerFindAll().then((r) => ({ data: r.data })),

  getById: (id: number): Promise<ApiResult<PdfDocument>> =>
    pdfToolkitControllerFindById(id).then((data) => ({ data })),

  update: (id: number, data: UpdatePdfDocumentRequest): Promise<ApiResult<PdfDocument>> =>
    pdfToolkitControllerUpdate(id, data).then((doc) => ({ data: doc })),

  delete: (id: number) => pdfToolkitControllerDelete(id),

  merge: (data: MergePdfRequest): Promise<ApiResult<PdfDocument>> =>
    pdfToolkitControllerMerge(data).then((doc) => ({ data: doc })),

  split: (id: number, data: SplitPdfRequest): Promise<ApiResult<PdfDocument[]>> =>
    pdfToolkitControllerSplit(id, data).then((r) => ({ data: r.data })),

  // ─── Multipart / binary (fetch) ───

  upload: (file: File, name: string) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<PdfDocument>('/pdf-documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params: { name },
    });
  },

  getDownloadUrl: (id: number) => `/api/v1/pdf-documents/${id}/download`,
};
