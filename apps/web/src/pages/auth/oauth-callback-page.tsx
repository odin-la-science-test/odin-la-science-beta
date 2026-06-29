import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { Loader2 } from 'lucide-react';

import { authApi } from '@/api';
import { initPreferencesSync, syncOnLogin } from '@/lib/preferences-sync';
import { useAuthStore } from '@/stores';

export function OAuthCallbackPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const error = searchParams.get('error');
    if (error) {
      const message = searchParams.get('message') ?? '';
      void navigate(`/login?error=${error}&message=${encodeURIComponent(message)}`, {
        replace: true,
      });
      return;
    }

    // httpOnly cookies are already set by the backend during the redirect
    // Fetch the user profile via /auth/me
    authApi
      .me()
      .then(async (response) => {
        setAuth(response.data);
        await syncOnLogin();
        initPreferencesSync();
        void navigate('/', { replace: true });
      })
      .catch(() => {
        void navigate('/login?error=oauth_failed', { replace: true });
      });
  }, [searchParams, navigate, setAuth]);

  return (
    <div
      className="flex h-screen items-center justify-center"
      role="status"
      aria-live="polite"
      aria-label={t('common.loading')}
    >
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-hidden="true" />
    </div>
  );
}
