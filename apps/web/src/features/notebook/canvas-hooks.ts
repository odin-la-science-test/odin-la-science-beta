import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { canvasApi, inventoryPickApi } from './api';
import type {
  CreateBlockLinkRequest,
  CreateBlockRequest,
  CreateMaterialUsageRequest,
  UpdateBlockRequest,
} from './types';

// ===============================================================
// CANVAS HOOKS — per-entry block canvas (React Flow). Every mutation
// invalidates the single canvas query so blocks/links/usages stay in sync.
// ===============================================================

export const canvasKeys = {
  canvas: (entryId: number) => ['notebook-canvas', entryId] as const,
  inventory: ['notebook-inventory-pick'] as const,
};

export const useCanvas = (notebookId: number, entryId: number) =>
  useQuery({
    queryKey: canvasKeys.canvas(entryId),
    queryFn: () => canvasApi.get(notebookId, entryId),
    enabled: !!notebookId && !!entryId,
  });

export const useInventoryPick = () =>
  useQuery({
    queryKey: canvasKeys.inventory,
    queryFn: () => inventoryPickApi.list().then((r) => r.data),
  });

function useCanvasInvalidate(entryId: number): () => Promise<unknown> {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: canvasKeys.canvas(entryId) });
}

export function useCreateBlock(notebookId: number, entryId: number) {
  const invalidate = useCanvasInvalidate(entryId);
  return useMutation({
    mutationFn: (data: CreateBlockRequest) => canvasApi.createBlock(notebookId, entryId, data),
    onSuccess: invalidate,
  });
}

export function useUpdateBlock(notebookId: number, entryId: number) {
  const invalidate = useCanvasInvalidate(entryId);
  return useMutation({
    mutationFn: ({ blockId, data }: { blockId: number; data: UpdateBlockRequest }) =>
      canvasApi.updateBlock(notebookId, entryId, blockId, data),
    onSuccess: invalidate,
  });
}

export function useDeleteBlock(notebookId: number, entryId: number) {
  const invalidate = useCanvasInvalidate(entryId);
  return useMutation({
    mutationFn: (blockId: number) => canvasApi.deleteBlock(notebookId, entryId, blockId),
    onSuccess: invalidate,
  });
}

export function useCreateLink(notebookId: number, entryId: number) {
  const invalidate = useCanvasInvalidate(entryId);
  return useMutation({
    mutationFn: (data: CreateBlockLinkRequest) => canvasApi.createLink(notebookId, entryId, data),
    onSuccess: invalidate,
  });
}

export function useDeleteLink(notebookId: number, entryId: number) {
  const invalidate = useCanvasInvalidate(entryId);
  return useMutation({
    mutationFn: (linkId: number) => canvasApi.deleteLink(notebookId, entryId, linkId),
    onSuccess: invalidate,
  });
}

export function useAddMaterial(notebookId: number, entryId: number) {
  const invalidate = useCanvasInvalidate(entryId);
  return useMutation({
    mutationFn: ({ blockId, data }: { blockId: number; data: CreateMaterialUsageRequest }) =>
      canvasApi.addMaterial(notebookId, entryId, blockId, data),
    onSuccess: invalidate,
  });
}

export function useDeleteMaterial(notebookId: number, entryId: number) {
  const invalidate = useCanvasInvalidate(entryId);
  return useMutation({
    mutationFn: ({ blockId, usageId }: { blockId: number; usageId: number }) =>
      canvasApi.deleteMaterial(notebookId, entryId, blockId, usageId),
    onSuccess: invalidate,
  });
}
