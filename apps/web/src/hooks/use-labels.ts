import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type CreateLabelRequest, type LabelDTO, labelsApi } from '@/api/endpoints/labels';
import { isApiError } from '@/api/errors';

export function useLabels(module: string, category: string) {
  return useQuery<LabelDTO[]>({
    queryKey: ['labels', module, category],
    queryFn: async () => {
      try {
        const res = await labelsApi.getLabels(module, category);
        return res.data;
      } catch (err) {
        const status = isApiError(err) ? err.status : undefined;
        if (status === 404 || status === 400) return [];
        throw err;
      }
    },
  });
}

export function useCreateLabel(module: string, category: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateLabelRequest) =>
      labelsApi.createLabel(module, category, data).then((r) => r.data),
    onSettled: () => qc.invalidateQueries({ queryKey: ['labels', module, category] }),
  });
}

export function useDeleteLabel(module: string, category: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => labelsApi.deleteLabel(id),
    onSettled: () => qc.invalidateQueries({ queryKey: ['labels', module, category] }),
  });
}
