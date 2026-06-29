import {
  validationControllerApprove,
  validationControllerBatchDelete,
  validationControllerCreate,
  validationControllerDelete,
  validationControllerFindAll,
  validationControllerFindById,
  validationControllerReject,
  validationControllerRestore,
  validationControllerSearch,
  validationControllerUpdate,
} from '@/api/generated/validations/validations';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateQualityValidationRequest,
  QualityValidation,
  UpdateQualityValidationRequest,
} from './types';

// ===============================================================================
// VALIDATION API — backed by the orval-generated client (AgDR-0080)
//
// Standard CRUD via orvalCrudApi; custom approve/reject workflow actions wrap the
// generated fns into the `{ data }` shape the hooks read. `DELETE
// `DELETE /<resource>/batch` takes a BatchIdsDto body (AgDR-LOCAL-0032).
// ===============================================================================

const crud = orvalCrudApi<
  QualityValidation,
  CreateQualityValidationRequest,
  UpdateQualityValidationRequest
>({
  getAll: () => validationControllerFindAll().then((r) => r.data),
  getById: (id) => validationControllerFindById(id),
  search: (query) => validationControllerSearch({ query }).then((r) => r.data),
  create: (data) => validationControllerCreate(data),
  update: (id, data) => validationControllerUpdate(id, data),
  delete: (id) => validationControllerDelete(id),
  restore: (id) => validationControllerRestore(id),
  batchDelete: (ids) => validationControllerBatchDelete({ ids }),
});

export const validationApi = {
  ...crud,
  // approve/reject require a `validatedBy` (validator name) on the contract; the
  // hooks supply the current user's name (the old client never sent it, so both
  // actions 400'd).
  approve: (id: number, validatedBy: string): Promise<ApiResult<QualityValidation>> =>
    validationControllerApprove(id, { validatedBy }).then((data) => ({ data })),
  reject: (
    id: number,
    validatedBy: string,
    comments?: string,
  ): Promise<ApiResult<QualityValidation>> =>
    validationControllerReject(id, { validatedBy, comments }).then((data) => ({ data })),
};
