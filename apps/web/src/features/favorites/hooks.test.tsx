/**
 * Tests for the TanStack-Query-backed favorites hooks (OLS #349). Favorites are
 * server state held in the `['favorites']` query cache — these tests are the
 * behavioral oracle for the refactor away from the hand-rolled Zustand store:
 * the query, the pure selectors, and the OPTIMISTIC add/remove mutations with
 * rollback on error. Hook behaviour is exercised via renderHook + a per-test
 * QueryClient/i18n wrapper (mirrors create-crud-hooks.test.tsx).
 */
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import type { UserFavoriteDTO } from '@/api/endpoints/favorites';
import i18n from '@/i18n';
import { useAuthStore } from '@/stores/auth-store';
import { createTestQueryClient } from '@/test/test-utils';

import {
  getFavoritesByModule,
  isFavorite,
  useAddFavorite,
  useFavorites,
  useIsFavorite,
  useRemoveFavorite,
} from './hooks';

// Mock the API to avoid network calls (ref: Kent C. Dodds — mock network requests).
const addMock = vi.fn(() => Promise.resolve({ data: {} }));
const removeMock = vi.fn(() => Promise.resolve());
const getAllMock = vi.fn<() => Promise<{ data: UserFavoriteDTO[] }>>(() =>
  Promise.resolve({ data: [] }),
);
vi.mock('@/api/endpoints/favorites', () => ({
  favoritesApi: {
    add: (...args: unknown[]) => addMock(...(args as [])),
    remove: (...args: unknown[]) => removeMock(...(args as [])),
    getAll: () => getAllMock(),
  },
}));

function makeFavorite(entityType: string, entityId: number): UserFavoriteDTO {
  return { id: entityId, entityType, entityId, createdAt: '2026-01-01T00:00:00.000Z' };
}

/** Fresh QueryClient + i18n wrapper, one client per renderHook call. */
function makeWrapper() {
  const client = createTestQueryClient();
  function Wrapper({ children }: { readonly children: ReactNode }) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </I18nextProvider>
    );
  }
  return Wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  getAllMock.mockResolvedValue({ data: [] });
  // The favorites query is gated on an authenticated, non-guest session.
  useAuthStore.setState({
    user: {
      id: '1',
      email: 'test@ols.fr',
      firstName: 'Test',
      lastName: 'User',
      role: 'USER',
      avatarId: null,
      authProvider: 'LOCAL',
      emailVerified: true,
    },
    isAuthenticated: true,
  });
});

describe('favorites — pure selectors', () => {
  const favorites = [
    makeFavorite('contacts', 1),
    makeFavorite('notes', 2),
    makeFavorite('contacts', 3),
  ];

  it('isFavorite matches by module + entity (coerces string ids)', () => {
    expect(isFavorite(favorites, 'contacts', 1)).toBe(true);
    expect(isFavorite(favorites, 'contacts', '1')).toBe(true);
    expect(isFavorite(favorites, 'notes', 1)).toBe(false);
    expect(isFavorite(favorites, 'contacts', 999)).toBe(false);
  });

  it('getFavoritesByModule filters by module', () => {
    const contactFavs = getFavoritesByModule(favorites, 'contacts');
    expect(contactFavs).toHaveLength(2);
    expect(contactFavs.every((f) => f.entityType === 'contacts')).toBe(true);
  });
});

describe('useFavorites — query', () => {
  it('fetches via favoritesApi.getAll for an authenticated user', async () => {
    getAllMock.mockResolvedValue({ data: [makeFavorite('contacts', 1)] });
    const { result } = renderHook(() => useFavorites(), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAllMock).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual([makeFavorite('contacts', 1)]);
  });

  it('is disabled for guests (no fetch)', () => {
    useAuthStore.setState({
      user: {
        id: 'g',
        email: '',
        firstName: '',
        lastName: '',
        role: 'GUEST',
      },
      isAuthenticated: true,
    });
    const { result } = renderHook(() => useFavorites(), { wrapper: makeWrapper() });

    expect(result.current.fetchStatus).toBe('idle');
    expect(getAllMock).not.toHaveBeenCalled();
  });
});

describe('useAddFavorite — optimistic insert', () => {
  it('optimistically adds, calls the api, and the entity becomes favorite', async () => {
    // Hold the api pending so the optimistic-state window is observable before
    // settle; gate resolution explicitly to avoid racing the invalidate refetch.
    let resolveAdd: () => void = () => undefined;
    addMock.mockImplementationOnce(
      () => new Promise<{ data: object }>((res) => (resolveAdd = () => res({ data: {} }))),
    );
    const wrapper = makeWrapper();
    const fav = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(fav.result.current.isSuccess).toBe(true));

    const add = renderHook(() => useAddFavorite(), { wrapper });
    const isFav = renderHook(() => useIsFavorite('contacts', 1), { wrapper });

    add.result.current.mutate({ moduleId: 'contacts', entityId: 1, label: 'Alice', route: '/c/1' });

    // Optimistic: the entity reads as favorite before the request settles.
    await waitFor(() => expect(isFav.result.current).toBe(true));
    expect(addMock).toHaveBeenCalledWith('contacts', 1);

    // The settle refetch reflects the persisted add.
    getAllMock.mockResolvedValue({ data: [makeFavorite('contacts', 1)] });
    resolveAdd();
    await waitFor(() => expect(add.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(isFav.result.current).toBe(true));
  });

  it('rolls back the optimistic insert when the api rejects', async () => {
    addMock.mockRejectedValueOnce(new Error('boom'));
    const wrapper = makeWrapper();
    const fav = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(fav.result.current.isSuccess).toBe(true));

    const add = renderHook(() => useAddFavorite(), { wrapper });
    const isFav = renderHook(() => useIsFavorite('contacts', 1), { wrapper });

    add.result.current.mutate({ moduleId: 'contacts', entityId: 1, label: 'Alice', route: '/c/1' });

    await waitFor(() => expect(add.result.current.isError).toBe(true));
    // After settle + rollback + invalidate refetch (empty), it is not favorite.
    await waitFor(() => expect(isFav.result.current).toBe(false));
  });
});

describe('useRemoveFavorite — optimistic delete', () => {
  it('optimistically removes and calls the api', async () => {
    getAllMock.mockResolvedValue({ data: [makeFavorite('contacts', 1)] });
    const wrapper = makeWrapper();
    const fav = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(fav.result.current.isSuccess).toBe(true));

    const remove = renderHook(() => useRemoveFavorite(), { wrapper });
    const isFav = renderHook(() => useIsFavorite('contacts', 1), { wrapper });
    expect(isFav.result.current).toBe(true);

    // The settle refetch must reflect the deletion, else invalidate re-adds it.
    getAllMock.mockResolvedValue({ data: [] });
    remove.result.current.mutate({ moduleId: 'contacts', entityId: 1 });

    await waitFor(() => expect(isFav.result.current).toBe(false));
    expect(removeMock).toHaveBeenCalledWith('contacts', 1);
    await waitFor(() => expect(remove.result.current.isSuccess).toBe(true));
  });

  it('rolls back the optimistic delete when the api rejects', async () => {
    getAllMock.mockResolvedValue({ data: [makeFavorite('contacts', 1)] });
    removeMock.mockRejectedValueOnce(new Error('boom'));
    const wrapper = makeWrapper();
    const fav = renderHook(() => useFavorites(), { wrapper });
    await waitFor(() => expect(fav.result.current.isSuccess).toBe(true));

    const remove = renderHook(() => useRemoveFavorite(), { wrapper });
    const isFav = renderHook(() => useIsFavorite('contacts', 1), { wrapper });

    remove.result.current.mutate({ moduleId: 'contacts', entityId: 1 });

    await waitFor(() => expect(remove.result.current.isError).toBe(true));
    // Rollback restores it; the invalidate refetch still returns it.
    await waitFor(() => expect(isFav.result.current).toBe(true));
  });
});
