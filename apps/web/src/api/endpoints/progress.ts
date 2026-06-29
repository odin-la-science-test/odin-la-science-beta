// PROGRESS API — backed by the orval-generated client (AgDR-0080).
import { progressControllerGet, progressControllerUpdate } from '@/api/generated/progress/progress';
import type { ProgressDto, UpdateProgressDto } from '@/api/generated/schemas';
import type { ApiResult } from '@/api/module-api-factory';

export type UserProgressDTO = ProgressDto;
export type { UpdateProgressDto };

export const progressApi = {
  get: (): Promise<ApiResult<ProgressDto>> => progressControllerGet().then((data) => ({ data })),
  update: (data: UpdateProgressDto): Promise<ApiResult<ProgressDto>> =>
    progressControllerUpdate(data).then((d) => ({ data: d })),
};
