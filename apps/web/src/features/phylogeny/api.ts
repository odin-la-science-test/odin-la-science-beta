import {
  phylogenyControllerBatchDelete,
  phylogenyControllerCreateNode,
  phylogenyControllerCreateTree,
  phylogenyControllerDeleteNode,
  phylogenyControllerDeleteTree,
  phylogenyControllerFindAllNodes,
  phylogenyControllerFindAllTrees,
  phylogenyControllerFindNodeById,
  phylogenyControllerFindTreeById,
  phylogenyControllerRestoreTree,
  phylogenyControllerSearchNodes,
  phylogenyControllerSearchTrees,
  phylogenyControllerUpdateNode,
  phylogenyControllerUpdateTree,
} from '@/api/generated/phylogeny/phylogeny';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreatePhyloNodeRequest,
  CreatePhyloTreeRequest,
  PhyloNode,
  PhyloTree,
  UpdatePhyloNodeRequest,
  UpdatePhyloTreeRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PHYLOGENY API — backed by the orval-generated client (AgDR-0080)
//
// Trees via orvalCrudApi; nodes are a sub-resource scoped to a treeId (manual,
// like notebook entries). PhyloTreeDto.nodeCount / PhyloNodeDto.childCount are
// now computed (Prisma `_count`) — they were read by the FE but never sent.
// ═══════════════════════════════════════════════════════════════════════════

export const phyloTreeApi = orvalCrudApi<PhyloTree, CreatePhyloTreeRequest, UpdatePhyloTreeRequest>(
  {
    getAll: () => phylogenyControllerFindAllTrees().then((r) => r.data),
    getById: (id) => phylogenyControllerFindTreeById(id),
    search: (query) => phylogenyControllerSearchTrees({ query }).then((r) => r.data),
    create: (data) => phylogenyControllerCreateTree(data),
    update: (id, data) => phylogenyControllerUpdateTree(id, data),
    delete: (id) => phylogenyControllerDeleteTree(id),
    restore: (id) => phylogenyControllerRestoreTree(id),
    batchDelete: (ids) => phylogenyControllerBatchDelete({ ids }),
  },
);

export const phyloNodeApi = {
  getAll: (treeId: number): Promise<ApiResult<PhyloNode[]>> =>
    phylogenyControllerFindAllNodes(treeId).then((r) => ({ data: r.data })),

  search: (treeId: number, query: string): Promise<ApiResult<PhyloNode[]>> =>
    phylogenyControllerSearchNodes(treeId, { query }).then((r) => ({ data: r.data })),

  getById: (treeId: number, nodeId: number): Promise<ApiResult<PhyloNode>> =>
    phylogenyControllerFindNodeById(treeId, nodeId).then((data) => ({ data })),

  create: (treeId: number, data: CreatePhyloNodeRequest): Promise<ApiResult<PhyloNode>> =>
    phylogenyControllerCreateNode(treeId, data).then((node) => ({ data: node })),

  update: (
    treeId: number,
    nodeId: number,
    data: UpdatePhyloNodeRequest,
  ): Promise<ApiResult<PhyloNode>> =>
    phylogenyControllerUpdateNode(treeId, nodeId, data).then((node) => ({ data: node })),

  delete: (treeId: number, nodeId: number) => phylogenyControllerDeleteNode(treeId, nodeId),
};
