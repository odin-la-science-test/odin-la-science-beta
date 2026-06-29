import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, createCrudHooks, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import { useAuthStore } from '@/stores/auth-store';

import { oosAlertApi } from './api';
import type {
  CreateOutOfSpecAlertRequest,
  OutOfSpecAlert,
  UpdateOutOfSpecAlertRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// OOS ALERT HOOKS - Generated via createCrudHooks factory + custom actions
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<
  OutOfSpecAlert,
  CreateOutOfSpecAlertRequest,
  UpdateOutOfSpecAlertRequest
>(oosAlertApi, 'oos-alerts', {
  optimistic: true,
  events: {
    created: 'oos-alert:created',
    updated: 'oos-alert:updated',
    deleted: 'oos-alert:deleted',
  },
  deleteErrorKey: 'oosAlert.deleteError',
  moduleId: 'oos-alert',
});

export const oosAlertKeys = crud.keys;
export const useMyAlerts = crud.useList;
export const useAlertDetail = crud.useDetail;
export const useSearchAlerts = crud.useSearch;
export const useCreateAlert = crud.useCreate;
export const useUpdateAlert = crud.useUpdate;
export const useDeleteAlert = crud.useDelete;
export const useRestoreAlert = crud.useRestore;
export const useBatchDeleteAlerts = crud.useBatchDelete;

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.oosAlert',
  accentColor: HUGIN_PRIMARY,
};

/** Investigate an OOS alert */
export function useInvestigateAlert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes: string }) => {
      const result = await oosAlertApi.investigate(id, notes).then((r) => r.data);
      logActivity(AL, 'investigate', 'search');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: oosAlertKeys.all }),
  });
}

/** Resolve an OOS alert (resolvedBy defaults to the current user's name) */
export function useResolveAlert() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes?: string }) => {
      const resolvedBy = user ? `${user.firstName} ${user.lastName}`.trim() : '';
      const result = await oosAlertApi.resolve(id, resolvedBy, notes).then((r) => r.data);
      logActivity(AL, 'resolve', 'check-circle');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: oosAlertKeys.all }),
  });
}
