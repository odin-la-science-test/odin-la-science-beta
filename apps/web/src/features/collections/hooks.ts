import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';

import { collectionsApi } from './api';
import type {
  AddMemberRequest,
  CreateCollectionRequest,
  ForkCollectionRequest,
  UpdateCollectionRequest,
} from './types';

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.collections',
  accentColor: HUGIN_PRIMARY,
};

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTIONS HOOKS - React Query hooks for collections feature
// ═══════════════════════════════════════════════════════════════════════════

// ─── Query keys ───

export const collectionsKeys = {
  all: ['collections'] as const,
  byModule: (moduleId: string) => ['collections', moduleId] as const,
  detail: (id: number) => ['collections', 'detail', id] as const,
  default: (moduleId: string) => ['collections', 'default', moduleId] as const,
  members: (collectionId: number) => ['collections', 'members', collectionId] as const,
};

// ─── Queries ───

export function useCollections(moduleId: string) {
  return useQuery({
    queryKey: collectionsKeys.byModule(moduleId),
    queryFn: () => collectionsApi.getAccessible(moduleId).then((r) => r.data),
  });
}

export function useCollectionDetail(id: number) {
  return useQuery({
    queryKey: collectionsKeys.detail(id),
    queryFn: () => collectionsApi.getById(id).then((r) => r.data),
    enabled: id > 0,
  });
}

export function useDefaultCollection(moduleId: string) {
  return useQuery({
    queryKey: collectionsKeys.default(moduleId),
    queryFn: () => collectionsApi.getOrCreateDefault(moduleId).then((r) => r.data),
  });
}

export function useCollectionMembers(collectionId: number) {
  return useQuery({
    queryKey: collectionsKeys.members(collectionId),
    queryFn: () => collectionsApi.listMembers(collectionId).then((r) => r.data),
    enabled: collectionId > 0,
  });
}

// ─── Mutations ───

export function useCreateCollection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateCollectionRequest) => {
      const result = await collectionsApi.create(data).then((r) => r.data);
      logActivity(AL, 'create', 'plus');
      return result;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: collectionsKeys.all }),
  });
}

export function useUpdateCollection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateCollectionRequest }) => {
      const result = await collectionsApi.update(id, data).then((r) => r.data);
      logActivity(AL, 'update', 'pencil');
      return result;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: collectionsKeys.all }),
  });
}

export function useDeleteCollection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await collectionsApi.delete(id);
      logActivity(AL, 'delete', 'trash-2');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: collectionsKeys.all }),
  });
}

export function useForkCollection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data?: ForkCollectionRequest }) => {
      const result = await collectionsApi.fork(id, data).then((r) => r.data);
      logActivity(AL, 'fork', 'copy');
      return result;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: collectionsKeys.all }),
  });
}

export function useAddMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      collectionId,
      data,
    }: {
      collectionId: number;
      data: AddMemberRequest;
    }) => {
      const result = await collectionsApi.addMember(collectionId, data);
      logActivity(AL, 'addMember', 'user-plus');
      return result;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: collectionsKeys.all }),
  });
}

export function useRemoveMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ collectionId, userId }: { collectionId: number; userId: number }) => {
      await collectionsApi.removeMember(collectionId, userId);
      logActivity(AL, 'removeMember', 'user-minus');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: collectionsKeys.all }),
  });
}
