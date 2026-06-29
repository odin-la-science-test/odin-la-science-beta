import {
  oosAlertControllerBatchDelete,
  oosAlertControllerCreate,
  oosAlertControllerDelete,
  oosAlertControllerFindAll,
  oosAlertControllerFindById,
  oosAlertControllerInvestigate,
  oosAlertControllerResolve,
  oosAlertControllerRestore,
  oosAlertControllerSearch,
  oosAlertControllerUpdate,
} from '@/api/generated/oos-alerts/oos-alerts';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateOutOfSpecAlertRequest,
  OutOfSpecAlert,
  UpdateOutOfSpecAlertRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// OOS ALERT API — backed by the orval-generated client (AgDR-0080)
//
// Standard CRUD via orvalCrudApi; custom investigate/resolve actions wrap the
// generated fns into the `{ data }` shape the hooks read. `DELETE
// `DELETE /<resource>/batch` takes a BatchIdsDto body (AgDR-LOCAL-0032).
// ═══════════════════════════════════════════════════════════════════════════

const crud = orvalCrudApi<OutOfSpecAlert, CreateOutOfSpecAlertRequest, UpdateOutOfSpecAlertRequest>(
  {
    getAll: () => oosAlertControllerFindAll().then((r) => r.data),
    getById: (id) => oosAlertControllerFindById(id),
    search: (query) => oosAlertControllerSearch({ query }).then((r) => r.data),
    create: (data) => oosAlertControllerCreate(data),
    update: (id, data) => oosAlertControllerUpdate(id, data),
    delete: (id) => oosAlertControllerDelete(id),
    restore: (id) => oosAlertControllerRestore(id),
    batchDelete: (ids) => oosAlertControllerBatchDelete({ ids }),
  },
);

export const oosAlertApi = {
  ...crud,
  investigate: (id: number, notes: string): Promise<ApiResult<OutOfSpecAlert>> =>
    oosAlertControllerInvestigate(id, { notes }).then((data) => ({ data })),
  // `resolvedBy` is a required free-text "who resolved this" field on the
  // contract; the hook supplies the current user's name (the old client never
  // sent it, so resolve always 400'd).
  resolve: (id: number, resolvedBy: string, notes?: string): Promise<ApiResult<OutOfSpecAlert>> =>
    oosAlertControllerResolve(id, { resolvedBy, notes }).then((data) => ({ data })),
};
