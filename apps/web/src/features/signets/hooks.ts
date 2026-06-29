import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { addSignetItems, removeSignetItem, signetsApi } from './api';
import type {
  AddItemRequest,
  CreateSignetRequest,
  Signet,
  SignetItem,
  UpdateSignetRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNETS HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Signet, CreateSignetRequest, UpdateSignetRequest>(
  signetsApi,
  'signets',
  {
    optimistic: true,
    moduleId: 'signets',
  },
);

export const signetsKeys = crud.keys;
export const useMySignets = crud.useList;
export const useSignetDetail = crud.useDetail;
export const useSearchSignets = crud.useSearch;
export const useCreateSignet = crud.useCreate;
export const useUpdateSignet = crud.useUpdate;
export const useDeleteSignet = crud.useDelete;
export const useRestoreSignet = crud.useRestore;

/**
 * The signet's items, for the drill-down page (#169). Derived from the detail
 * query — the backend embeds `items` in the SignetDto — so it shares that
 * query's cache entry and fires no extra request.
 */
export const useSignetItems = (
  signetId: number,
): {
  data?: SignetItem[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
} => {
  const { data, isLoading, isError, refetch } = useSignetDetail(signetId);
  return {
    data: data?.items,
    isLoading,
    isError,
    refetch: () => {
      void refetch();
    },
  };
};

/** Add an item to a signet */
export const useAddItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, data }: { collectionId: number; data: AddItemRequest }) =>
      addSignetItems(collectionId, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: signetsKeys.all }),
  });
};

/** Remove an item from a signet */
export const useRemoveItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, itemId }: { collectionId: number; itemId: number }) =>
      removeSignetItem(collectionId, itemId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: signetsKeys.all }),
  });
};
