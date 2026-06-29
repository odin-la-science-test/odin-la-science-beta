// MODULES API — backed by the orval-generated client (AgDR-0080).
import type { ModuleType } from '@/api/generated/enums';
import {
  moduleAccessControllerGetAll,
  moduleAccessControllerGetByKey,
  moduleAccessControllerGetByType,
} from '@/api/generated/module-access/module-access';
import type { AppModuleDto } from '@/api/generated/schemas';
import type { ApiResult } from '@/api/module-api-factory';

export type AppModuleDTO = AppModuleDto;
export type { ModuleType } from '@/api/generated/enums';

export const modulesApi = {
  /** Fetches all modules in the catalogue */
  getAll: (): Promise<ApiResult<AppModuleDto[]>> =>
    moduleAccessControllerGetAll().then((r) => ({ data: r.data })),

  /** Fetches modules by type (MUNIN_ATLAS or HUGIN_LAB) */
  getByType: (type: ModuleType): Promise<ApiResult<AppModuleDto[]>> =>
    moduleAccessControllerGetByType(type).then((r) => ({ data: r.data })),

  /** Fetches a specific module by its key */
  getByKey: (key: string): Promise<ApiResult<AppModuleDto>> =>
    moduleAccessControllerGetByKey(key).then((data) => ({ data })),
};
