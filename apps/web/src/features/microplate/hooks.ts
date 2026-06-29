import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { microplateApi, templateApi, wellApi } from './api';
import type {
  ApplyContentRequest,
  CreateMicroPlateRequest,
  CreatePlateTemplateRequest,
  CreateWellContentRequest,
  CreateWellRequest,
  CreateWellResultRequest,
  MicroPlate,
  UpdateMicroPlateRequest,
  UpdateWellRequest,
} from './types';

// ===============================================================
// MICROPLATE HOOKS - CRUD hooks for plates + manual hooks for wells
// ===============================================================

// --- Plates (via factory) ---

const crud = createCrudHooks<MicroPlate, CreateMicroPlateRequest, UpdateMicroPlateRequest>(
  microplateApi,
  'microplates',
  {
    optimistic: true,
    events: {
      created: 'microplates:created',
      updated: 'microplates:updated',
      deleted: 'microplates:deleted',
    },
    deleteErrorKey: 'microplate.deleteError',
    moduleId: 'microplate',
  },
);

export const microplateKeys = crud.keys;
export const useMyPlates = crud.useList;
export const usePlateDetail = crud.useDetail;
export const useSearchPlates = crud.useSearch;
export const useCreatePlate = crud.useCreate;
export const useUpdatePlate = crud.useUpdate;
export const useDeletePlate = crud.useDelete;
export const useRestorePlate = crud.useRestore;
export const useBatchDeletePlates = crud.useBatchDelete;

// --- Wells (manual hooks scoped to plateId) ---

export const wellKeys = {
  all: (plateId: number) => ['wells', plateId] as const,
};

export const useWells = (plateId: number) =>
  useQuery({
    queryKey: wellKeys.all(plateId),
    queryFn: () => wellApi.getAll(plateId).then((res) => res.data),
    enabled: !!plateId,
  });

// No well search: the backend exposes no `/microplates/{id}/wells/search` route.

export function useCreateWell(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateWellRequest) => wellApi.create(plateId, data).then((res) => res.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: wellKeys.all(plateId) }),
        qc.invalidateQueries({ queryKey: microplateKeys.all }),
      ]),
  });
}

export function useUpdateWell(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wellId, data }: { wellId: number; data: UpdateWellRequest }) =>
      wellApi.update(plateId, wellId, data).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: wellKeys.all(plateId) }),
  });
}

export function useDeleteWell(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (wellId: number) => wellApi.delete(plateId, wellId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: wellKeys.all(plateId) }),
        qc.invalidateQueries({ queryKey: microplateKeys.all }),
      ]),
  });
}

// --- Well contents (multi-element + colour merge) ---

function invalidateWells(qc: ReturnType<typeof useQueryClient>, plateId: number): Promise<unknown> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: wellKeys.all(plateId) }),
    qc.invalidateQueries({ queryKey: microplateKeys.all }),
  ]);
}

export function useApplyContent(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ApplyContentRequest) =>
      wellApi.applyContent(plateId, data).then((res) => res.data),
    onSuccess: () => invalidateWells(qc, plateId),
  });
}

export function useAddContent(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wellId, data }: { wellId: number; data: CreateWellContentRequest }) =>
      wellApi.addContent(plateId, wellId, data).then((res) => res.data),
    onSuccess: () => invalidateWells(qc, plateId),
  });
}

export function useDeleteContent(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wellId, contentId }: { wellId: number; contentId: number }) =>
      wellApi.deleteContent(plateId, wellId, contentId).then((res) => res.data),
    onSuccess: () => invalidateWells(qc, plateId),
  });
}

// --- Well results ---

export function useAddResult(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wellId, data }: { wellId: number; data: CreateWellResultRequest }) =>
      wellApi.addResult(plateId, wellId, data).then((res) => res.data),
    onSuccess: () => invalidateWells(qc, plateId),
  });
}

export function useDeleteResult(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wellId, resultId }: { wellId: number; resultId: number }) =>
      wellApi.deleteResult(plateId, wellId, resultId).then((res) => res.data),
    onSuccess: () => invalidateWells(qc, plateId),
  });
}

// --- Templates ---

export const templateKeys = {
  all: ['microplate-templates'] as const,
};

export const useTemplates = () =>
  useQuery({
    queryKey: templateKeys.all,
    queryFn: () => templateApi.getAll().then((res) => res.data),
  });

export function useCreateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePlateTemplateRequest) =>
      templateApi.create(data).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKeys.all }),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => templateApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKeys.all }),
  });
}

export function useApplyTemplate(plateId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (templateId: number) =>
      templateApi.apply(plateId, templateId).then((res) => res.data),
    onSuccess: () => invalidateWells(qc, plateId),
  });
}
