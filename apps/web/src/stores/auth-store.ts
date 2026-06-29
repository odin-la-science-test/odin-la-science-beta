import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { RoleType } from '@/api/generated/enums';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

export type AuthProviderType = 'LOCAL' | 'GOOGLE' | 'CAS_UNIV_LILLE';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: RoleType;
  avatarId?: string | null;
  authProvider?: AuthProviderType;
  emailVerified?: boolean;
  mfaEnabled?: boolean;
}

export function getAvatarUrl(avatarId?: string | null): string | undefined {
  if (!avatarId) return undefined;
  return `/avatars/${avatarId}.svg`;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  setAuth: (user: User) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  isGuest: () => boolean;
}

/** Shape written to localStorage by the persist middleware. */
interface PersistedAuthState {
  user: User | null;
  isAuthenticated: boolean;
}

/**
 * `partialize` for the auth persist store — the localStorage write boundary.
 *
 * AgDR-0050 persist convention #5 / AgDR-0131 (ASVS V14) / AgDR-0133 (GDPR
 * local-data lifecycle): no real-user PII in localStorage. An authenticated
 * user's `user` (email, name, avatar) is therefore NOT persisted — it is
 * re-fetched from the server via `authApi.me()` on boot (App.tsx), which is the
 * authoritative source. Only `isAuthenticated` is persisted, to drive the boot
 * gate (ProtectedRoute) and the `me()` trigger without a login-page flash on
 * reload.
 *
 * Exception — guest sessions: the guest `user` is an anonymous, synthetic
 * identity minted server-side with empty email/name (auth.controller.ts
 * `guest()`), so it carries no PII; and `me()` cannot restore it (guests have no
 * DB profile). It must therefore persist for the guest session to survive a
 * reload — `isGuest()` and every `user?.role === 'GUEST'` check depend on it.
 */
export function persistAuthState(
  state: Pick<AuthState, 'user' | 'isAuthenticated'>,
): PersistedAuthState {
  return {
    user: state.user?.role === 'GUEST' ? state.user : null,
    isAuthenticated: state.isAuthenticated,
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,

      setAuth: (user) =>
        set({
          user,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
        }),

      updateUser: (userData) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...userData } : null,
        })),

      isGuest: () => get().user?.role === 'GUEST',
    }),
    {
      name: LOCAL_STORAGE_KEYS.auth,
      version: 1,
      // Inline arrow (keeps zustand's state-type inference) delegating to the
      // exported, unit-tested pure boundary.
      partialize: (state) => persistAuthState(state),
      // AgDR-0050 Tier-1 validate-and-reset: a corrupted/incompatible persisted
      // blob falls back to defaults rather than poisoning the auth gate. Mirrors
      // the convention shared by every other persisted store (e.g. theme-store).
      merge: validatedMerge<AuthState>(),
    },
  ),
);
