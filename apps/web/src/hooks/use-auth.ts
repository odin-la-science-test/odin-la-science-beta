import { useLocation, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authApi, type AuthResponse, type LoginCredentials, type RegisterData } from '@/api';
import type { ApiResponse } from '@/api/http';
import { initPreferencesSync, stopPreferencesSync, syncOnLogin } from '@/lib/preferences-sync';
import { isRecord } from '@/lib/utils';
import { useAuthStore } from '@/stores';

/** Extract a safe redirect path from react-router's loosely-typed location.state. */
function readFromPath(state: unknown): string | undefined {
  if (!isRecord(state)) return undefined;
  const from = state.from;
  if (!isRecord(from)) return undefined;
  return typeof from.pathname === 'string' ? from.pathname : undefined;
}

/**
 * Resolve the post-login redirect target, applying the open-redirect guard.
 *
 * Prefers react-router's location.state.from (in-app <Navigate>); falls back to
 * the ?next= query param set by the hard 401 redirect (forceLogout), which loses
 * router state (AgDR-0079 §8). Only same-origin absolute paths are honoured
 * (no '//host' open-redirect); anything else collapses to '/'.
 */
function useSafeRedirectPath(): string {
  const location = useLocation();
  const rawFrom =
    readFromPath(location.state) ?? new URLSearchParams(location.search).get('next') ?? undefined;
  return rawFrom?.startsWith('/') && !rawFrom.startsWith('//') ? rawFrom : '/';
}

const useLoginSuccess = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);
  const from = useSafeRedirectPath();

  return async (response: ApiResponse<AuthResponse>) => {
    const { user } = response.data;
    setAuth(user);
    void queryClient.invalidateQueries({ queryKey: ['modules'] });
    await syncOnLogin();
    initPreferencesSync();
    void navigate(from, { replace: true });
  };
};

export const useLogin = () => {
  const handleSuccess = useLoginSuccess();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authApi.login(credentials),
    onSuccess: handleSuccess,
  });
};

export const useGuestLogin = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);
  const from = useSafeRedirectPath();

  return useMutation({
    mutationFn: authApi.guest,
    onSuccess: (response) => {
      const { user } = response.data;
      setAuth(user);
      void queryClient.invalidateQueries({ queryKey: ['modules'] });
      // No syncOnLogin/initPreferencesSync: guests have no account
      // in the DB, so no server-side preferences. Local preferences (theme,
      // language, density) stay in localStorage and are applied normally.
      void navigate(from, { replace: true });
    },
  });
};

export const useRegister = () => {
  const handleSuccess = useLoginSuccess();

  return useMutation({
    mutationFn: (data: RegisterData) => authApi.register(data),
    onSuccess: handleSuccess,
  });
};

export const useLogout = () => {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    stopPreferencesSync();
    try {
      await authApi.logout();
    } catch {
      // Ignore server-side logout errors
    }
    queryClient.clear();
    logout();
    void navigate('/login');
  };

  return { logout: handleLogout };
};
