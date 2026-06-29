import {
  reservationControllerBatchDelete,
  reservationControllerCancel,
  reservationControllerConfirm,
  reservationControllerCreate,
  reservationControllerDelete,
  reservationControllerFindAll,
  reservationControllerFindById,
  reservationControllerRestore,
  reservationControllerSearch,
  reservationControllerUpdate,
} from '@/api/generated/reservations/reservations';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type { CreateReservationRequest, Reservation, UpdateReservationRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION API — backed by the orval-generated client (AgDR-0080)
//
// Standard CRUD via orvalCrudApi; custom confirm/cancel workflow actions wrap the
// generated fns into the `{ data }` shape the hooks read. `DELETE
// /reservations/batch` takes a `{ ids: number[] }` body.
// ═══════════════════════════════════════════════════════════════════════════

const crud = orvalCrudApi<Reservation, CreateReservationRequest, UpdateReservationRequest>({
  getAll: () => reservationControllerFindAll().then((r) => r.data),
  getById: (id) => reservationControllerFindById(id),
  search: (query) => reservationControllerSearch({ query }).then((r) => r.data),
  create: (data) => reservationControllerCreate(data),
  update: (id, data) => reservationControllerUpdate(id, data),
  delete: (id) => reservationControllerDelete(id),
  restore: (id) => reservationControllerRestore(id),
  batchDelete: (ids) => reservationControllerBatchDelete({ ids }),
});

export const reservationApi = {
  ...crud,
  confirm: (id: number): Promise<ApiResult<Reservation>> =>
    reservationControllerConfirm(id).then((data) => ({ data })),
  cancel: (id: number): Promise<ApiResult<Reservation>> =>
    reservationControllerCancel(id).then((data) => ({ data })),
};
