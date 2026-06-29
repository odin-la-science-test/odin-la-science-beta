import { useTranslation } from 'react-i18next';
import {
  type QueryKey,
  useMutation,
  type UseMutationResult,
  useQueryClient,
} from '@tanstack/react-query';

import { getApiErrorDetail } from '@/api/errors';
import { toast } from '@/hooks/use-toast';
import { logger } from '@/lib/logger';

export interface UseOptimisticMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  queryKey: QueryKey;
  /** Optimistically updates the cached data before the server responds. */
  updateCache: (oldData: TData[] | undefined, variables: TVariables) => TData[];
  /** Optional i18n key for the error toast (defaults to 'common.error'). */
  errorMessageKey?: string;
  /** Optional extra callback after mutation settles (success or error). */
  onSettled?: () => void;
  /**
   * Record a history command on success. Receives the pre-mutation snapshots so
   * the caller can recover the entity's previousData (AgDR-0197 command log).
   */
  onRecord?: (
    variables: TVariables,
    data: TData,
    snapshots: [QueryKey, TData[] | undefined][],
  ) => void;
}

export function useOptimisticMutation<TData, TVariables>(
  options: UseOptimisticMutationOptions<TData, TVariables>,
): UseMutationResult<TData, Error, TVariables> {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const {
    mutationFn,
    queryKey,
    updateCache,
    errorMessageKey,
    onSettled: extraOnSettled,
    onRecord,
  } = options;

  return useMutation<TData, Error, TVariables, { snapshots: [QueryKey, TData[] | undefined][] }>({
    mutationFn,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey });
      // Snapshot + update ALL matching queries (prefix match handles collectionId variants)
      const entries = queryClient.getQueriesData<TData[]>({ queryKey });
      const snapshots: [QueryKey, TData[] | undefined][] = entries.map(([key, data]) => [
        key,
        data,
      ]);
      for (const [key] of entries) {
        queryClient.setQueryData<TData[]>(key, (old) => updateCache(old, variables));
      }
      return { snapshots };
    },
    onError: (_error, _variables, context) => {
      if (context?.snapshots) {
        for (const [key, data] of context.snapshots) {
          queryClient.setQueryData<TData[]>(key, data);
        }
      }
      logger.warn('Optimistic mutation failed, rolled back', _error);
      // Only show a toast when errorMessageKey is explicitly provided (delete operations).
      // Create/update editors handle their own error toasts in catch blocks.
      if (errorMessageKey !== undefined) {
        const detail = getApiErrorDetail(_error);
        toast({
          title: detail ?? t(errorMessageKey),
          variant: 'destructive',
        });
      }
    },
    onSuccess: (data, variables, context) => {
      onRecord?.(variables, data, context.snapshots);
    },
    onSettled: () => {
      extraOnSettled?.();
      // return → mutation stays `pending` until the refetch settles (TanStack Query guidance)
      return queryClient.invalidateQueries({ queryKey });
    },
  });
}
