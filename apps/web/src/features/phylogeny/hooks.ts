import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { phyloNodeApi, phyloTreeApi } from './api';
import type {
  CreatePhyloNodeRequest,
  CreatePhyloTreeRequest,
  PhyloTree,
  UpdatePhyloNodeRequest,
  UpdatePhyloTreeRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PHYLOGENY HOOKS - CRUD hooks for trees + manual hooks for nodes
// ═══════════════════════════════════════════════════════════════════════════

// ─── Trees (via factory) ───

const crud = createCrudHooks<PhyloTree, CreatePhyloTreeRequest, UpdatePhyloTreeRequest>(
  phyloTreeApi,
  'phylo-trees',
  {
    optimistic: true,
    events: {
      created: 'phylo-trees:created',
      updated: 'phylo-trees:updated',
      deleted: 'phylo-trees:deleted',
    },
    deleteErrorKey: 'phylogeny.deleteError',
    moduleId: 'phylogeny',
  },
);

export const phyloTreeKeys = crud.keys;
export const useMyPhyloTrees = crud.useList;
export const usePhyloTreeDetail = crud.useDetail;
export const useSearchPhyloTrees = crud.useSearch;
export const useCreatePhyloTree = crud.useCreate;
export const useUpdatePhyloTree = crud.useUpdate;
export const useDeletePhyloTree = crud.useDelete;
export const useRestorePhyloTree = crud.useRestore;
export const useBatchDeletePhyloTrees = crud.useBatchDelete;

// ─── Nodes (manual hooks scoped to treeId) ───

export const nodeKeys = {
  all: (treeId: number) => ['phylo-nodes', treeId] as const,
  search: (treeId: number, query: string) => ['phylo-nodes', treeId, 'search', query] as const,
};

export const usePhyloNodes = (treeId: number) =>
  useQuery({
    queryKey: nodeKeys.all(treeId),
    queryFn: () => phyloNodeApi.getAll(treeId).then((res) => res.data),
    enabled: !!treeId,
  });

export const useSearchNodes = (treeId: number, query: string) =>
  useQuery({
    queryKey: nodeKeys.search(treeId, query),
    queryFn: () => phyloNodeApi.search(treeId, query).then((res) => res.data),
    enabled: !!treeId && query.length >= 2,
  });

export function useCreateNode(treeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePhyloNodeRequest) =>
      phyloNodeApi.create(treeId, data).then((res) => res.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: nodeKeys.all(treeId) }),
        qc.invalidateQueries({ queryKey: phyloTreeKeys.all }),
      ]),
  });
}

export function useUpdateNode(treeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ nodeId, data }: { nodeId: number; data: UpdatePhyloNodeRequest }) =>
      phyloNodeApi.update(treeId, nodeId, data).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: nodeKeys.all(treeId) }),
  });
}

export function useDeleteNode(treeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (nodeId: number) => phyloNodeApi.delete(treeId, nodeId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: nodeKeys.all(treeId) }),
        qc.invalidateQueries({ queryKey: phyloTreeKeys.all }),
      ]),
  });
}
