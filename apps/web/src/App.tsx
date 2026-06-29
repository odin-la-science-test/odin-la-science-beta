import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { RouterProvider } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';

import { RootErrorBoundary } from '@/components/common/root-error-boundary';
import { Toaster, TooltipProvider } from '@/components/ui';

import { authApi } from './api';
import { initPreferencesSync } from './lib/preferences-sync';
import { queryClient } from './lib/query-client';
import { router } from './router';
import { useAuthStore, useLanguageStore, useThemeStore } from './stores';
import { setHistoryQueryClient } from './stores/history-store';
import { useProgressStore } from './stores/progress-store';

import './i18n';

// Initialize history store with QueryClient for CommandResolver
setHistoryQueryClient(queryClient);

function App() {
  const { t } = useTranslation();
  const initTheme = useThemeStore((state) => state.initTheme);
  const initLanguage = useLanguageStore((state) => state.initLanguage);

  // Initialise theme and language on mount
  useEffect(() => {
    initTheme();
    initLanguage();
  }, [initTheme, initLanguage]);

  // Validate the session on startup (the httpOnly cookie may have expired)
  // Guests have no profile in DB — skip validation and preferences sync
  useEffect(() => {
    const { isAuthenticated, isGuest } = useAuthStore.getState();
    if (isAuthenticated && !isGuest()) {
      authApi
        .me()
        .then((res) => {
          useAuthStore.getState().setAuth(res.data);
          initPreferencesSync();
          void useProgressStore.getState().hydrate();
          // Favorites are TanStack Query server state (AgDR-0049/0058): the
          // `useFavorites` query fetches on mount once authenticated — no
          // explicit hydration here.
        })
        .catch(() => {
          queryClient.clear();
          useAuthStore.getState().logout();
        });
    }
  }, []);

  // Update document title based on language
  useEffect(() => {
    document.title = `${t('common.appName')} - ${t('common.tagline')}`;
  }, [t]);

  return (
    <RootErrorBoundary>
      {/* reducedMotion="user" — every motion/react animation app-wide honours the
          OS prefers-reduced-motion setting (WCAG 2.3.3, AgDR-0141). */}
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
            <Toaster />
          </QueryClientProvider>
        </TooltipProvider>
      </MotionConfig>
    </RootErrorBoundary>
  );
}

export default App;
