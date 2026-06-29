import {
  cellCultureControllerBatchDelete,
  cellCultureControllerCreate,
  cellCultureControllerCreateCryoSample,
  cellCultureControllerCreateMediumChange,
  cellCultureControllerCreatePassage,
  cellCultureControllerDelete,
  cellCultureControllerDeleteCryoSample,
  cellCultureControllerDeleteMediumChange,
  cellCultureControllerDeletePassage,
  cellCultureControllerFindAll,
  cellCultureControllerFindAllCryoSamples,
  cellCultureControllerFindAllMediumChanges,
  cellCultureControllerFindAllPassages,
  cellCultureControllerFindById,
  cellCultureControllerFindCryoSampleById,
  cellCultureControllerFindPassageById,
  cellCultureControllerRestore,
  cellCultureControllerSearch,
  cellCultureControllerSearchCryoSamples,
  cellCultureControllerSearchPassages,
  cellCultureControllerUpdate,
  cellCultureControllerUpdateCryoSample,
  cellCultureControllerUpdateMediumChange,
  cellCultureControllerUpdatePassage,
} from '@/api/generated/cell-cultures/cell-cultures';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CellCulture,
  CreateCellCultureRequest,
  CreateCryoSampleRequest,
  CreateMediumChangeRequest,
  CreatePassageRequest,
  CryoSample,
  MediumChange,
  Passage,
  UpdateCellCultureRequest,
  UpdateCryoSampleRequest,
  UpdateMediumChangeRequest,
  UpdatePassageRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL CULTURE API — backed by the orval-generated client (AgDR-0080)
//
// Culture via orvalCrudApi; passages / cryo-samples / medium-changes are
// sub-resources scoped to a cultureId (manual, like notebook entries).
// CellCultureDto now carries passage/cryo counts, passages/cryo their parent
// cultureName, and cryo a storageLocationName — all read by the FE but never
// sent before (computed via Prisma `_count`, a culture-name include, and a
// batched storage-location lookup).
// ═══════════════════════════════════════════════════════════════════════════

export const cellCultureApi = orvalCrudApi<
  CellCulture,
  CreateCellCultureRequest,
  UpdateCellCultureRequest
>({
  getAll: () => cellCultureControllerFindAll().then((r) => r.data),
  getById: (id) => cellCultureControllerFindById(id),
  search: (query) => cellCultureControllerSearch({ query }).then((r) => r.data),
  create: (data) => cellCultureControllerCreate(data),
  update: (id, data) => cellCultureControllerUpdate(id, data),
  delete: (id) => cellCultureControllerDelete(id),
  restore: (id) => cellCultureControllerRestore(id),
  batchDelete: (ids) => cellCultureControllerBatchDelete({ ids }),
});

// ─── Passages (scoped to a culture) ───

export const passageApi = {
  getAll: (cultureId: number): Promise<ApiResult<Passage[]>> =>
    cellCultureControllerFindAllPassages(cultureId).then((r) => ({ data: r.data })),

  getById: (cultureId: number, passageId: number): Promise<ApiResult<Passage>> =>
    cellCultureControllerFindPassageById(cultureId, passageId).then((data) => ({ data })),

  create: (cultureId: number, data: CreatePassageRequest): Promise<ApiResult<Passage>> =>
    cellCultureControllerCreatePassage(cultureId, data).then((p) => ({ data: p })),

  update: (
    cultureId: number,
    passageId: number,
    data: UpdatePassageRequest,
  ): Promise<ApiResult<Passage>> =>
    cellCultureControllerUpdatePassage(cultureId, passageId, data).then((p) => ({ data: p })),

  delete: (cultureId: number, passageId: number) =>
    cellCultureControllerDeletePassage(cultureId, passageId),

  search: (cultureId: number, query: string): Promise<ApiResult<Passage[]>> =>
    cellCultureControllerSearchPassages(cultureId, { query }).then((r) => ({ data: r.data })),
};

// ─── Cryo Samples (scoped to a culture) ───

export const cryoSampleApi = {
  getAll: (cultureId: number): Promise<ApiResult<CryoSample[]>> =>
    cellCultureControllerFindAllCryoSamples(cultureId).then((r) => ({ data: r.data })),

  getById: (cultureId: number, sampleId: number): Promise<ApiResult<CryoSample>> =>
    cellCultureControllerFindCryoSampleById(cultureId, sampleId).then((data) => ({ data })),

  create: (cultureId: number, data: CreateCryoSampleRequest): Promise<ApiResult<CryoSample>> =>
    cellCultureControllerCreateCryoSample(cultureId, data).then((s) => ({ data: s })),

  update: (
    cultureId: number,
    sampleId: number,
    data: UpdateCryoSampleRequest,
  ): Promise<ApiResult<CryoSample>> =>
    cellCultureControllerUpdateCryoSample(cultureId, sampleId, data).then((s) => ({ data: s })),

  delete: (cultureId: number, sampleId: number) =>
    cellCultureControllerDeleteCryoSample(cultureId, sampleId),

  search: (cultureId: number, query: string): Promise<ApiResult<CryoSample[]>> =>
    cellCultureControllerSearchCryoSamples(cultureId, { query }).then((r) => ({ data: r.data })),
};

// ─── Medium Changes (scoped to a culture) ───

export const mediumChangeApi = {
  getAll: (cultureId: number): Promise<ApiResult<MediumChange[]>> =>
    cellCultureControllerFindAllMediumChanges(cultureId).then((r) => ({ data: r.data })),

  create: (cultureId: number, data: CreateMediumChangeRequest): Promise<ApiResult<MediumChange>> =>
    cellCultureControllerCreateMediumChange(cultureId, data).then((c) => ({ data: c })),

  update: (
    cultureId: number,
    changeId: number,
    data: UpdateMediumChangeRequest,
  ): Promise<ApiResult<MediumChange>> =>
    cellCultureControllerUpdateMediumChange(cultureId, changeId, data).then((c) => ({ data: c })),

  delete: (cultureId: number, changeId: number) =>
    cellCultureControllerDeleteMediumChange(cultureId, changeId),
};
