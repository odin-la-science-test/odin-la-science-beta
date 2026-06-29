import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, createCrudHooks, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import { formatUserName } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';

import { validationApi } from './api';
import type {
  CreateQualityValidationRequest,
  QualityValidation,
  UpdateQualityValidationRequest,
} from './types';

// ===============================================================================
// VALIDATION HOOKS - Generated via createCrudHooks factory + custom workflow hooks
// ===============================================================================

const crud = createCrudHooks<
  QualityValidation,
  CreateQualityValidationRequest,
  UpdateQualityValidationRequest
>(validationApi, 'quality-validations', {
  optimistic: true,
  events: {
    created: 'validation:created',
    updated: 'validation:updated',
    deleted: 'validation:deleted',
  },
  deleteErrorKey: 'validation.deleteError',
  moduleId: 'validation',
});

export const validationKeys = crud.keys;
export const useMyValidations = crud.useList;
export const useValidationDetail = crud.useDetail;
export const useSearchValidations = crud.useSearch;
export const useCreateValidation = crud.useCreate;
export const useUpdateValidation = crud.useUpdate;
export const useDeleteValidation = crud.useDelete;
export const useRestoreValidation = crud.useRestore;
export const useBatchDeleteValidations = crud.useBatchDelete;

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.validation',
  accentColor: HUGIN_PRIMARY,
};

/** Approve a pending validation (validatedBy defaults to the current user's name) */
export function useApproveValidation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async (id: number) => {
      const validatedBy = user ? formatUserName(user) : '';
      const result = await validationApi.approve(id, validatedBy).then((r) => r.data);
      logActivity(AL, 'approve', 'check-circle');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: validationKeys.all }),
  });
}

/** Reject a pending validation (validatedBy defaults to the current user's name) */
export function useRejectValidation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async ({ id, comments }: { id: number; comments?: string }) => {
      const validatedBy = user ? formatUserName(user) : '';
      const result = await validationApi.reject(id, validatedBy, comments).then((r) => r.data);
      logActivity(AL, 'reject', 'x-circle');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: validationKeys.all }),
  });
}
