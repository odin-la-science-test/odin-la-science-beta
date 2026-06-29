import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { z } from 'zod';

import type { MfaRequiredResponse, SessionLimitResponse } from '@/api/endpoints/auth';
import { isApiError } from '@/api/errors';
import { ApiErrorAlert, AuthHeader, AuthInputField, AuthLayout } from '@/components/common';
import { Button, Card, CardContent, CardHeader, CardTitle, Separator } from '@/components/ui';
import { useGuestLogin, useLogin } from '@/hooks';
import { isRecord } from '@/lib/utils';

import { MfaChallengeDialog } from './components/mfa-challenge-dialog';
import { OAuthProviders } from './components/oauth-providers';
import { SessionLimitDialog } from './components/session-limit-dialog';

/** Maps OAuth error codes to i18n keys (avoids dynamic key interpolation). */
function getOAuthErrorKey(error: string): string {
  switch (error) {
    case 'cas_error':
      return 'auth.oauthError.cas_error';
    case 'google_error':
      return 'auth.oauthError.google_error';
    case 'oauth_failed':
      return 'auth.oauthError.oauth_failed';
    case 'provider_conflict':
      return 'auth.oauthError.provider_conflict';
    default:
      return 'auth.oauthError.default';
  }
}

/** Narrows an unknown error-response body to {@link MfaRequiredResponse}. */
function isMfaRequiredResponse(data: unknown): data is MfaRequiredResponse {
  return isRecord(data) && data.mfaRequired === true;
}

/** Narrows an unknown error-response body to {@link SessionLimitResponse}. */
function isSessionLimitResponse(data: unknown): data is SessionLimitResponse {
  return isRecord(data) && Array.isArray(data.activeSessions);
}

const loginSchema = z.object({
  email: z.email({ message: 'auth.emailInvalid' }).min(1, 'auth.emailRequired'),
  password: z.string().min(8, 'auth.passwordMin'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const oauthError = searchParams.get('error');
  const { mutate: login, isPending, error } = useLogin();
  const { mutate: loginAsGuest, isPending: isGuestPending, error: guestError } = useGuestLogin();
  const [sessionLimitData, setSessionLimitData] = useState<SessionLimitResponse | null>(null);
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);

  const clearCredentials = useCallback(() => {
    setCredentials(null);
  }, []);

  useEffect(() => () => clearCredentials(), [clearCredentials]);

  const handleMfaSubmit = (mfaCode: string) => {
    if (!credentials) return;
    setMfaError(null);
    login(
      { ...credentials, mfaCode },
      {
        onSuccess: () => {
          setMfaRequired(false);
          clearCredentials();
        },
        onError: (err) => {
          if (isApiError(err)) {
            setMfaError(t('auth.mfa.invalidCode'));
          }
        },
      },
    );
  };

  const handleMfaRecoverySubmit = (recoveryCode: string) => {
    if (!credentials) return;
    setMfaError(null);
    login(
      { ...credentials, recoveryCode },
      {
        onSuccess: () => {
          setMfaRequired(false);
          clearCredentials();
        },
        onError: (err) => {
          if (isApiError(err)) {
            setMfaError(t('auth.mfa.invalidCode'));
          }
        },
      },
    );
  };

  // Filter out the session-limit error (handled by the dialog)
  const isSessionLimitError = error && isApiError(error) && error.status === 409;
  const isMfaError =
    error && isApiError(error) && error.status === 401 && isMfaRequiredResponse(error.problem);
  const displayError =
    isSessionLimitError || isMfaError || mfaRequired ? null : (error ?? guestError);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (data: LoginFormData) => {
    setCredentials({ email: data.email, password: data.password });
    login(data, {
      onSuccess: () => {
        clearCredentials();
      },
      onError: (err) => {
        if (isApiError(err) && err.status === 409) {
          const responseData = err.problem;
          if (isSessionLimitResponse(responseData)) {
            setSessionLimitData(responseData);
            return;
          }
        }
        if (isApiError(err) && err.status === 401) {
          const responseData = err.problem;
          if (isMfaRequiredResponse(responseData)) {
            setMfaRequired(true);
            return;
          }
        }
        clearCredentials();
      },
    });
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md">
        <AuthHeader subtitle={t('common.tagline')} compact />

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card variant="glass">
            <CardHeader className="pb-2 text-center">
              <CardTitle className="text-xl">{t('auth.signIn')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Live region: API / OAuth errors are announced to assistive tech */}
              <div role="alert" aria-live="assertive" className="contents">
                {/* OAuth Error (AgDR-0241 pattern 3): show the accurate SSO-failure
                    remedy — the explicit, already-localized message is honored by
                    getErrorInfo, so NO `fallbackMessageKey` here (it would wrongly
                    surface the credentials remedy for a no-credentials SSO failure). */}
                {oauthError && (
                  <ApiErrorAlert
                    error={{
                      message: t(getOAuthErrorKey(oauthError), t('auth.oauthError.default')),
                    }}
                  />
                )}

                {/* Error Alert */}
                <ApiErrorAlert error={displayError} fallbackMessageKey="auth.loginFailed" />
              </div>

              <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-3">
                <AuthInputField
                  id="email"
                  type="email"
                  label={t('auth.email')}
                  placeholder={t('auth.emailPlaceholder')}
                  autoComplete="email"
                  register={register('email')}
                  error={errors.email ? t(errors.email.message ?? '') : undefined}
                  labelClassName="text-sm font-medium"
                  errorClassName="mt-1"
                />

                <AuthInputField
                  id="password"
                  type="password"
                  label={t('auth.password')}
                  placeholder={t('auth.passwordPlaceholder')}
                  autoComplete="current-password"
                  register={register('password')}
                  error={errors.password ? t(errors.password.message ?? '') : undefined}
                  labelClassName="text-sm font-medium"
                  errorClassName="mt-1"
                />

                <div className="flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t('auth.forgotPassword')}
                  </Link>
                </div>

                <Button type="submit" className="w-full" variant="default" loading={isPending}>
                  {t('auth.signIn')}
                </Button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-3">
                <Separator className="flex-1" />
                <span className="text-xs text-muted-foreground uppercase">{t('auth.or')}</span>
                <Separator className="flex-1" />
              </div>

              <OAuthProviders />

              {/* Guest Login */}
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => loginAsGuest()}
                loading={isGuestPending}
              >
                {t('auth.continueAsGuest')}
              </Button>

              {/* Sign Up Link */}
              <p className="text-center text-sm text-muted-foreground">
                {t('auth.noAccount')}{' '}
                <Link
                  to="/register"
                  className="relative font-medium text-primary transition-all duration-200 after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-primary/60 after:transition-all after:duration-300 hover:text-primary/90 hover:after:w-full"
                >
                  {t('auth.signUp')}
                </Link>
              </p>
            </CardContent>
          </Card>

          {/* Discover Link — outside card */}
          <p className="mt-4 text-center text-xs text-muted-foreground/40">
            <Link to="/" className="transition-colors hover:text-muted-foreground">
              {t('auth.discoverPlatform')}
            </Link>
          </p>
        </motion.div>
      </div>

      {mfaRequired && credentials && (
        <MfaChallengeDialog
          isPending={isPending}
          onSubmitCode={handleMfaSubmit}
          onSubmitRecoveryCode={handleMfaRecoverySubmit}
          onCancel={() => {
            setMfaRequired(false);
            setMfaError(null);
            clearCredentials();
          }}
          error={mfaError}
        />
      )}

      {sessionLimitData && credentials && (
        <SessionLimitDialog
          data={sessionLimitData}
          credentials={credentials}
          onRevoked={() => {
            setSessionLimitData(null);
            login(credentials, {
              onSuccess: () => clearCredentials(),
              onError: () => clearCredentials(),
            });
          }}
          onClose={() => {
            setSessionLimitData(null);
            clearCredentials();
          }}
        />
      )}
    </AuthLayout>
  );
}
