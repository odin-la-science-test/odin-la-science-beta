import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, createCrudHooks, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';

import { createFileShare, createTextShare, getByShareCode, quickShareApi } from './api';
import type { CreateFileShareParams, CreateTextShareRequest, SharedItem } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// QUICKSHARE HOOKS - Generated via createCrudHooks factory + custom hooks
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<SharedItem, CreateTextShareRequest, CreateTextShareRequest>(
  quickShareApi,
  'quickshare',
  {
    optimistic: false,
    moduleId: 'quickshare',
    // Terminal delete: the backend reclaims the shared files immediately, so the
    // share cannot be restored — never promise an undo that would fail (AgDR-0197).
    undoableDelete: false,
  },
);

// ─── Keys (extend factory keys with custom ones) ───

export const quickShareKeys = {
  ...crud.keys,
  byCode: (code: string) => [...crud.keys.all, 'code', code] as const,
};

// ─── Standard hooks from factory ───

export const useMyShares = crud.useList;
export const useSearchShares = crud.useSearch;
export const useDeleteShare = crud.useDelete;

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.quickshare',
  accentColor: HUGIN_PRIMARY,
};

// ─── Custom hooks ───

/** Share detail by code */
export const useShareByCode = (code: string) =>
  useQuery({
    queryKey: quickShareKeys.byCode(code),
    queryFn: () => getByShareCode(code).then((res) => res.data),
    enabled: !!code,
  });

/** Create a text share */
export const useCreateTextShare = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateTextShareRequest) => {
      const result = await createTextShare(data).then((res) => res.data);
      logActivity(AL, 'createText', 'type');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: quickShareKeys.list() }),
  });
};

/** Create a file share */
export const useCreateFileShare = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: CreateFileShareParams) => {
      const result = await createFileShare(params).then((res) => res.data);
      logActivity(AL, 'createFile', 'file-up');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: quickShareKeys.list() }),
  });
};
