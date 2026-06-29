import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type ActivityLogConfig, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';

import { pdfToolkitApi } from './api';
import type { MergePdfRequest, SplitPdfRequest, UpdatePdfDocumentRequest } from './types';

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.pdfToolkit',
  accentColor: HUGIN_PRIMARY,
};

// ═══════════════════════════════════════════════════════════════════════════
// PDF TOOLKIT HOOKS — manual hooks (upload is multipart; merge/split are custom ops)
// ═══════════════════════════════════════════════════════════════════════════

export const pdfToolkitKeys = {
  all: ['pdf-toolkit'] as const,
  list: () => [...pdfToolkitKeys.all, 'list'] as const,
  detail: (id: number) => [...pdfToolkitKeys.all, 'detail', id] as const,
};

export function useMyPdfDocuments() {
  return useQuery({
    queryKey: pdfToolkitKeys.list(),
    queryFn: () => pdfToolkitApi.getMyDocuments().then((r) => r.data),
  });
}

export function usePdfDocumentDetail(id: number) {
  return useQuery({
    queryKey: pdfToolkitKeys.detail(id),
    queryFn: () => pdfToolkitApi.getById(id).then((r) => r.data),
    enabled: id > 0,
  });
}

export function useUploadPdf() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, name }: { file: File; name: string }) => {
      const result = await pdfToolkitApi.upload(file, name).then((r) => r.data);
      logActivity(AL, 'create', 'plus');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pdfToolkitKeys.all }),
  });
}

export function useUpdatePdfDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdatePdfDocumentRequest }) => {
      const result = await pdfToolkitApi.update(id, data).then((r) => r.data);
      logActivity(AL, 'update', 'pencil');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pdfToolkitKeys.all }),
  });
}

export function useDeletePdfDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await pdfToolkitApi.delete(id);
      logActivity(AL, 'delete', 'trash-2');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pdfToolkitKeys.all }),
  });
}

export function useMergePdfs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: MergePdfRequest) => {
      const result = await pdfToolkitApi.merge(data).then((r) => r.data);
      logActivity(AL, 'create', 'combine');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pdfToolkitKeys.all }),
  });
}

export function useSplitPdf() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: SplitPdfRequest }) => {
      const result = await pdfToolkitApi.split(id, data).then((r) => r.data);
      logActivity(AL, 'create', 'scissors');
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pdfToolkitKeys.all }),
  });
}
