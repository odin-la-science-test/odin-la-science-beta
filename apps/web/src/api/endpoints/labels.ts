// LABELS API — backed by the orval-generated client (AgDR-0080).
import {
  labelControllerCreateLabel,
  labelControllerDeleteLabel,
  labelControllerGetLabels,
} from '@/api/generated/labels/labels';
import type { CreateLabelDto, LabelDto } from '@/api/generated/schemas';
import type { ApiResult } from '@/api/module-api-factory';

export type LabelDTO = LabelDto;
export type CreateLabelRequest = CreateLabelDto;

export const labelsApi = {
  getLabels: (module: string, category: string): Promise<ApiResult<LabelDto[]>> =>
    labelControllerGetLabels(module, category).then((r) => ({ data: r.data })),

  createLabel: (
    module: string,
    category: string,
    data: CreateLabelDto,
  ): Promise<ApiResult<LabelDto>> =>
    labelControllerCreateLabel(module, category, data).then((d) => ({ data: d })),

  deleteLabel: (id: number) => labelControllerDeleteLabel(id),
};
