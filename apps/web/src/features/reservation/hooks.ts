import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, createCrudHooks, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';

import { reservationApi } from './api';
import type { CreateReservationRequest, Reservation, UpdateReservationRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION HOOKS - Generated via createCrudHooks factory + custom hooks
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Reservation, CreateReservationRequest, UpdateReservationRequest>(
  reservationApi,
  'reservations',
  {
    optimistic: true,
    events: {
      created: 'reservation:created',
      updated: 'reservation:updated',
      deleted: 'reservation:deleted',
    },
    deleteErrorKey: 'reservation.deleteError',
    moduleId: 'reservation',
  },
);

export const reservationKeys = crud.keys;
export const useMyReservations = crud.useList;
export const useReservationDetail = crud.useDetail;
export const useSearchReservations = crud.useSearch;
export const useCreateReservation = crud.useCreate;
export const useUpdateReservation = crud.useUpdate;
export const useDeleteReservation = crud.useDelete;
export const useRestoreReservation = crud.useRestore;
export const useBatchDeleteReservations = crud.useBatchDelete;

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.reservation',
  accentColor: HUGIN_PRIMARY,
};

/** Confirm a reservation */
export function useConfirmReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const result = await reservationApi.confirm(id).then((r) => r.data);
      logActivity(AL, 'confirm', 'check-circle');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservationKeys.all }),
  });
}

/** Cancel a reservation */
export function useCancelReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const result = await reservationApi.cancel(id).then((r) => r.data);
      logActivity(AL, 'cancel', 'x-circle');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservationKeys.all }),
  });
}
