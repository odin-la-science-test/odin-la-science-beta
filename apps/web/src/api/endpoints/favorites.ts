// FAVORITES API — backed by the orval-generated client (AgDR-0080).
import {
  favoritesControllerAdd,
  favoritesControllerGetAll,
  favoritesControllerRemove,
} from '@/api/generated/favorites/favorites';
import type { FavoriteDto } from '@/api/generated/schemas';
import type { ApiResult } from '@/api/module-api-factory';

export type UserFavoriteDTO = FavoriteDto;

export const favoritesApi = {
  getAll: (): Promise<ApiResult<FavoriteDto[]>> =>
    favoritesControllerGetAll().then((r) => ({ data: r.data })),
  add: (entityType: string, entityId: number): Promise<ApiResult<FavoriteDto>> =>
    favoritesControllerAdd({ entityType, entityId }).then((d) => ({ data: d })),
  remove: (entityType: string, entityId: number) => favoritesControllerRemove(entityType, entityId),
};
