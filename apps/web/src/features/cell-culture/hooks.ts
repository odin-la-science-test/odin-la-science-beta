import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { cellCultureApi, cryoSampleApi, mediumChangeApi, passageApi } from './api';
import type {
  CellCulture,
  CreateCellCultureRequest,
  CreateCryoSampleRequest,
  CreateMediumChangeRequest,
  CreatePassageRequest,
  UpdateCellCultureRequest,
  UpdateCryoSampleRequest,
  UpdateMediumChangeRequest,
  UpdatePassageRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL CULTURE HOOKS - CRUD hooks for cultures + manual hooks for children
// ═══════════════════════════════════════════════════════════════════════════

// ─── Cultures (via factory) ───

const crud = createCrudHooks<CellCulture, CreateCellCultureRequest, UpdateCellCultureRequest>(
  cellCultureApi,
  'cell-cultures',
  {
    optimistic: true,
    events: {
      created: 'cell-cultures:created',
      updated: 'cell-cultures:updated',
      deleted: 'cell-cultures:deleted',
    },
    deleteErrorKey: 'cellCulture.deleteError',
    moduleId: 'cell-culture',
  },
);

export const cultureKeys = crud.keys;
export const useMyCultures = crud.useList;
export const useCultureDetail = crud.useDetail;
export const useSearchCultures = crud.useSearch;
export const useCreateCulture = crud.useCreate;
export const useUpdateCulture = crud.useUpdate;
/** Ready-made in-view patch handler (AgDR-LOCAL-0021 §3) — no per-page buildFieldPatch wrapper. */
export const useCultureFieldPatch = crud.useFieldPatch;
export const useDeleteCulture = crud.useDelete;
export const useBatchDeleteCultures = crud.useBatchDelete;
export const useRestoreCulture = crud.useRestore;

// ─── Passages (manual hooks scoped to cultureId) ───

export const passageKeys = {
  all: (cultureId: number) => ['cell-culture-passages', cultureId] as const,
  search: (cultureId: number, query: string) =>
    ['cell-culture-passages', cultureId, 'search', query] as const,
};

export const usePassages = (cultureId: number) =>
  useQuery({
    queryKey: passageKeys.all(cultureId),
    queryFn: () => passageApi.getAll(cultureId).then((res) => res.data),
    enabled: !!cultureId,
  });

export function useCreatePassage(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePassageRequest) =>
      passageApi.create(cultureId, data).then((res) => res.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: passageKeys.all(cultureId) }),
        qc.invalidateQueries({ queryKey: cultureKeys.all }),
      ]),
  });
}

export function useUpdatePassage(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ passageId, data }: { passageId: number; data: UpdatePassageRequest }) =>
      passageApi.update(cultureId, passageId, data).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: passageKeys.all(cultureId) }),
  });
}

export function useDeletePassage(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (passageId: number) => passageApi.delete(cultureId, passageId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: passageKeys.all(cultureId) }),
        qc.invalidateQueries({ queryKey: cultureKeys.all }),
      ]),
  });
}

// ─── Cryo Samples (manual hooks scoped to cultureId) ───

export const cryoKeys = {
  all: (cultureId: number) => ['cell-culture-cryo-samples', cultureId] as const,
  search: (cultureId: number, query: string) =>
    ['cell-culture-cryo-samples', cultureId, 'search', query] as const,
};

export const useCryoSamples = (cultureId: number) =>
  useQuery({
    queryKey: cryoKeys.all(cultureId),
    queryFn: () => cryoSampleApi.getAll(cultureId).then((res) => res.data),
    enabled: !!cultureId,
  });

export function useCreateCryoSample(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCryoSampleRequest) =>
      cryoSampleApi.create(cultureId, data).then((res) => res.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: cryoKeys.all(cultureId) }),
        qc.invalidateQueries({ queryKey: cultureKeys.all }),
      ]),
  });
}

export function useUpdateCryoSample(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sampleId, data }: { sampleId: number; data: UpdateCryoSampleRequest }) =>
      cryoSampleApi.update(cultureId, sampleId, data).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: cryoKeys.all(cultureId) }),
  });
}

export function useDeleteCryoSample(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sampleId: number) => cryoSampleApi.delete(cultureId, sampleId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: cryoKeys.all(cultureId) }),
        qc.invalidateQueries({ queryKey: cultureKeys.all }),
      ]),
  });
}

// ─── Medium Changes (manual hooks scoped to cultureId) ───

export const mediumChangeKeys = {
  all: (cultureId: number) => ['cell-culture-medium-changes', cultureId] as const,
};

export const useMediumChanges = (cultureId: number) =>
  useQuery({
    queryKey: mediumChangeKeys.all(cultureId),
    queryFn: () => mediumChangeApi.getAll(cultureId).then((res) => res.data),
    enabled: !!cultureId,
  });

export function useCreateMediumChange(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMediumChangeRequest) =>
      mediumChangeApi.create(cultureId, data).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: mediumChangeKeys.all(cultureId) }),
  });
}

export function useUpdateMediumChange(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ changeId, data }: { changeId: number; data: UpdateMediumChangeRequest }) =>
      mediumChangeApi.update(cultureId, changeId, data).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: mediumChangeKeys.all(cultureId) }),
  });
}

export function useDeleteMediumChange(cultureId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (changeId: number) => mediumChangeApi.delete(cultureId, changeId),
    onSuccess: () => qc.invalidateQueries({ queryKey: mediumChangeKeys.all(cultureId) }),
  });
}
