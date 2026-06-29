import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { UserFavoriteDTO } from '@/api/endpoints/favorites';
import { favoritesApi } from '@/api/endpoints/favorites';
import { logger } from '@/lib/logger';
import { useAuthStore } from '@/stores/auth-store';

// ═══════════════════════════════════════════════════════════════════════════
// FAVORITES HOOKS — Cross-module favorites as TanStack Query server state
// (AgDR-0049/0058: server state lives in the query cache, not a Zustand store).
// ═══════════════════════════════════════════════════════════════════════════

const log = logger.tagged('favorites');

/**
 * A favorite the UI wants to toggle. `label`/`route` are display-only hints kept
 * for call-site ergonomics (FavoriteButton already has them); the backend only
 * stores the (entityType, entityId) pair, so they are not persisted server-side.
 */
export interface FavoriteItem {
  moduleId: string;
  entityId: string | number;
  label: string;
  route: string;
}

export const favoritesKeys = {
  all: ['favorites'] as const,
};

/** Server state shape held in the `['favorites']` query cache. */
type FavoritesCache = UserFavoriteDTO[];

// ─── Pure selectors over the favorites array ───

export function isFavorite(
  favorites: FavoritesCache,
  moduleId: string,
  entityId: string | number,
): boolean {
  return favorites.some((f) => f.entityType === moduleId && f.entityId === Number(entityId));
}

export function getFavoritesByModule(favorites: FavoritesCache, moduleId: string): FavoritesCache {
  return favorites.filter((f) => f.entityType === moduleId);
}

/**
 * The user's favorites. Disabled for guests (no DB profile → guaranteed 403),
 * mirroring the other authed queries (notifications, buffer-calc). TanStack
 * fetches on mount once an authenticated, non-guest session exists — replacing
 * the old explicit `hydrate()` call on auth.
 */
export function useFavorites() {
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: favoritesKeys.all,
    queryFn: () => favoritesApi.getAll().then((r) => r.data),
    enabled: isAuthenticated && !isGuest,
  });
}

/** `useFavorites` filtered to a single module. */
export function useFavoritesByModule(moduleId: string): FavoritesCache {
  const { data } = useFavorites();
  return getFavoritesByModule(data ?? [], moduleId);
}

/** Whether a given entity is favorited. */
export function useIsFavorite(moduleId: string, entityId: string | number): boolean {
  const { data } = useFavorites();
  return isFavorite(data ?? [], moduleId, entityId);
}

// ─── Mutations: optimistic add / remove ───

/** Optimistic context snapshot, shared by the add/remove rollback handlers. */
interface MutationContext {
  previous: FavoritesCache | undefined;
}

async function snapshot(queryClient: ReturnType<typeof useQueryClient>): Promise<MutationContext> {
  // Cancel in-flight refetches so they don't clobber the optimistic write.
  await queryClient.cancelQueries({ queryKey: favoritesKeys.all });
  return { previous: queryClient.getQueryData<FavoritesCache>(favoritesKeys.all) };
}

/** Add a favorite — optimistic insert with rollback on error. */
export function useAddFavorite() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, FavoriteItem, MutationContext>({
    mutationFn: (item) => favoritesApi.add(item.moduleId, Number(item.entityId)),
    onMutate: async (item) => {
      const ctx = await snapshot(queryClient);
      const exists = isFavorite(ctx.previous ?? [], item.moduleId, item.entityId);
      if (!exists) {
        // Optimistic row; `id`/`createdAt` are placeholders overwritten by the
        // onSettled refetch with the server-assigned values.
        const optimistic: UserFavoriteDTO = {
          id: -Date.now(),
          entityType: item.moduleId,
          entityId: Number(item.entityId),
          createdAt: new Date().toISOString(),
        };
        queryClient.setQueryData<FavoritesCache>(favoritesKeys.all, [
          ...(ctx.previous ?? []),
          optimistic,
        ]);
      }
      return ctx;
    },
    onError: (err, _item, ctx) => {
      log.error('Failed to add favorite', err);
      if (ctx) queryClient.setQueryData(favoritesKeys.all, ctx.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: favoritesKeys.all }),
  });
}

/** Remove a favorite — optimistic delete with rollback on error. */
export function useRemoveFavorite() {
  const queryClient = useQueryClient();
  return useMutation<
    unknown,
    Error,
    { moduleId: string; entityId: string | number },
    MutationContext
  >({
    mutationFn: ({ moduleId, entityId }) => favoritesApi.remove(moduleId, Number(entityId)),
    onMutate: async ({ moduleId, entityId }) => {
      const ctx = await snapshot(queryClient);
      queryClient.setQueryData<FavoritesCache>(
        favoritesKeys.all,
        (ctx.previous ?? []).filter(
          (f) => !(f.entityType === moduleId && f.entityId === Number(entityId)),
        ),
      );
      return ctx;
    },
    onError: (err, _vars, ctx) => {
      log.error('Failed to remove favorite', err);
      if (ctx) queryClient.setQueryData(favoritesKeys.all, ctx.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: favoritesKeys.all }),
  });
}

/**
 * Convenience toggle bundling add + remove, preserving the FavoriteButton UX
 * (optimistic star flip). Returns a stable `toggle(item, currentlyFavorite)`.
 */
export function useToggleFavorite() {
  const add = useAddFavorite();
  const remove = useRemoveFavorite();
  const toggle = (item: FavoriteItem, currentlyFavorite: boolean) => {
    if (currentlyFavorite) {
      remove.mutate({ moduleId: item.moduleId, entityId: item.entityId });
    } else {
      add.mutate(item);
    }
  };
  return { toggle, add, remove };
}
