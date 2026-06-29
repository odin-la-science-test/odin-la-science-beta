import {
  microplateControllerAddWellContent,
  microplateControllerAddWellResult,
  microplateControllerApplyContent,
  microplateControllerApplyTemplate,
  microplateControllerBatchDelete,
  microplateControllerCreate,
  microplateControllerCreateTemplate,
  microplateControllerCreateWell,
  microplateControllerDelete,
  microplateControllerDeleteTemplate,
  microplateControllerDeleteWell,
  microplateControllerDeleteWellContent,
  microplateControllerDeleteWellResult,
  microplateControllerFindAll,
  microplateControllerFindAllWells,
  microplateControllerFindById,
  microplateControllerFindWellById,
  microplateControllerListTemplates,
  microplateControllerRestore,
  microplateControllerSearch,
  microplateControllerUpdate,
  microplateControllerUpdateWell,
} from '@/api/generated/microplates/microplates';
import api from '@/api/http';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  ApplyContentRequest,
  CreateMicroPlateRequest,
  CreatePlateTemplateRequest,
  CreateWellContentRequest,
  CreateWellRequest,
  CreateWellResultRequest,
  MicroPlate,
  PlateTemplate,
  UpdateMicroPlateRequest,
  UpdateWellRequest,
  Well,
} from './types';

// ===============================================================
// MICROPLATE API — backed by the orval-generated client (AgDR-0080)
//
// No `batchDelete`: the backend exposes no `DELETE /microplates/batch` route.
// Wells are a sub-resource (list/get/create/update/delete); no wells/search
// route exists (that FE method was a phantom).
// ===============================================================

export const microplateApi = orvalCrudApi<
  MicroPlate,
  CreateMicroPlateRequest,
  UpdateMicroPlateRequest
>({
  getAll: () => microplateControllerFindAll().then((r) => r.data),
  getById: (id) => microplateControllerFindById(id),
  search: (query) => microplateControllerSearch({ query }).then((r) => r.data),
  create: (data) => microplateControllerCreate(data),
  update: (id, data) => microplateControllerUpdate(id, data),
  delete: (id) => microplateControllerDelete(id),
  restore: (id) => microplateControllerRestore(id),
  batchDelete: (ids) => microplateControllerBatchDelete({ ids }),
});

export const wellApi = {
  getAll: (plateId: number): Promise<ApiResult<Well[]>> =>
    microplateControllerFindAllWells(plateId).then((r) => ({ data: r.data })),

  getById: (plateId: number, wellId: number): Promise<ApiResult<Well>> =>
    microplateControllerFindWellById(plateId, wellId).then((data) => ({ data })),

  create: (plateId: number, data: CreateWellRequest): Promise<ApiResult<Well>> =>
    microplateControllerCreateWell(plateId, data).then((well) => ({ data: well })),

  update: (plateId: number, wellId: number, data: UpdateWellRequest): Promise<ApiResult<Well>> =>
    microplateControllerUpdateWell(plateId, wellId, data).then((well) => ({ data: well })),

  delete: (plateId: number, wellId: number) => microplateControllerDeleteWell(plateId, wellId),

  // Multi-element contents (colour merge + bulk fill)
  applyContent: (plateId: number, data: ApplyContentRequest): Promise<ApiResult<Well[]>> =>
    microplateControllerApplyContent(plateId, data).then((r) => ({ data: r.data })),

  addContent: (
    plateId: number,
    wellId: number,
    data: CreateWellContentRequest,
  ): Promise<ApiResult<Well>> =>
    microplateControllerAddWellContent(plateId, wellId, data).then((well) => ({ data: well })),

  deleteContent: (plateId: number, wellId: number, contentId: number): Promise<ApiResult<Well>> =>
    microplateControllerDeleteWellContent(plateId, wellId, contentId).then((well) => ({
      data: well,
    })),

  // Free-form results
  addResult: (
    plateId: number,
    wellId: number,
    data: CreateWellResultRequest,
  ): Promise<ApiResult<Well>> =>
    microplateControllerAddWellResult(plateId, wellId, data).then((well) => ({ data: well })),

  deleteResult: (plateId: number, wellId: number, resultId: number): Promise<ApiResult<Well>> =>
    microplateControllerDeleteWellResult(plateId, wellId, resultId).then((well) => ({ data: well })),
};

// --- Templates ---

export const templateApi = {
  getAll: (): Promise<ApiResult<PlateTemplate[]>> =>
    microplateControllerListTemplates().then((r) => ({ data: r.data })),

  create: (data: CreatePlateTemplateRequest): Promise<ApiResult<PlateTemplate>> =>
    microplateControllerCreateTemplate(data).then((tpl) => ({ data: tpl })),

  delete: (id: number) => microplateControllerDeleteTemplate(id),

  apply: (plateId: number, templateId: number): Promise<ApiResult<Well[]>> =>
    microplateControllerApplyTemplate(plateId, templateId).then((r) => ({ data: r.data })),
};

// --- Binary exports (blob downloads via the raw axios client) ---

export const exportApi = {
  xlsx: (plateId: number): Promise<Blob> =>
    api
      .get<Blob>(`/microplates/${plateId}/export/xlsx`, { responseType: 'blob' })
      .then((r) => r.data),

  pdf: (plateId: number): Promise<Blob> =>
    api.get<Blob>(`/microplates/${plateId}/export/pdf`, { responseType: 'blob' }).then((r) => r.data),
};
