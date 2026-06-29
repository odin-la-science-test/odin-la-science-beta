import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { z } from 'zod';

import { authApi } from '@/api/endpoints/auth';
import { isApiError } from '@/api/errors';
import { AuthHeader, AuthInputField, AuthLayout } from '@/components/common';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { passwordField } from '@/lib/password-policy';

const resetSchema = z
  .object({
    newPassword: passwordField,
    confirmPassword: z.string().min(1, 'auth.passwordMin'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'auth.passwordMismatch',
    path: ['confirmPassword'],
  });

type ResetFormData = z.infer<typeof resetSchema>;

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [isPending, setIsPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (data: ResetFormData) => {
    if (!token) return;
    setIsPending(true);
    setErrorKey(null);
    try {
      await authApi.resetPassword(token, data.newPassword);
      setSuccess(true);
      setTimeout(() => void navigate('/login'), 3000);
    } catch (err) {
      // Don't blame the link for every failure (#338): a 4xx means the request
      // was rejected (the backend returns 400 "token invalide ou expiré"), but a
      // network/5xx error is not the link's fault — show a neutral retry message.
      const status = isApiError(err) ? err.status : undefined;
      setErrorKey(
        status !== undefined && status >= 400 && status < 500
          ? 'auth.resetPasswordInvalidToken'
          : 'auth.resetPasswordError',
      );
    } finally {
      setIsPending(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout>
        <div className="w-full max-w-md">
          <AuthHeader subtitle={t('common.tagline')} compact />
          <Card variant="glass">
            <CardContent className="space-y-4 py-8 text-center">
              <XCircle className="mx-auto h-12 w-12 text-destructive" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">{t('auth.resetPasswordInvalidToken')}</p>
              <div className="flex flex-col items-center gap-2">
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-primary transition-colors hover:text-primary/80"
                >
                  {t('auth.requestNewResetLink')}
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('auth.backToLogin')}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md">
        <AuthHeader subtitle={t('common.tagline')} compact />

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card variant="glass">
            <CardHeader className="pb-2 text-center">
              <CardTitle className="text-xl">{t('auth.resetPasswordTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {success ? (
                <div role="status" aria-live="polite" className="space-y-4 py-4 text-center">
                  <CheckCircle className="mx-auto h-12 w-12 text-emerald-500" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">{t('auth.resetPasswordSuccess')}</p>
                </div>
              ) : (
                <>
                  {errorKey && (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="rounded-md border border-destructive/20 bg-destructive/10 p-3"
                    >
                      <p className="text-sm text-destructive">{t(errorKey)}</p>
                      {errorKey === 'auth.resetPasswordInvalidToken' && (
                        <Link
                          to="/forgot-password"
                          className="mt-2 inline-block text-sm font-medium text-primary transition-colors hover:text-primary/80"
                        >
                          {t('auth.requestNewResetLink')}
                        </Link>
                      )}
                    </div>
                  )}

                  <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-3">
                    <AuthInputField
                      id="newPassword"
                      type="password"
                      label={t('auth.newPassword')}
                      placeholder={t('auth.passwordPlaceholder')}
                      autoComplete="new-password"
                      register={register('newPassword')}
                      error={errors.newPassword ? t(errors.newPassword.message ?? '') : undefined}
                      labelClassName="text-sm font-medium"
                      errorClassName="mt-1"
                    />

                    <AuthInputField
                      id="confirmPassword"
                      type="password"
                      label={t('auth.confirmPassword')}
                      placeholder={t('auth.confirmPasswordPlaceholder')}
                      autoComplete="new-password"
                      register={register('confirmPassword')}
                      error={
                        errors.confirmPassword ? t(errors.confirmPassword.message ?? '') : undefined
                      }
                      labelClassName="text-sm font-medium"
                      errorClassName="mt-1"
                    />

                    <Button type="submit" className="w-full" variant="default" loading={isPending}>
                      {t('auth.resetPassword')}
                    </Button>
                  </form>
                </>
              )}

              <p className="text-center text-sm">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('auth.backToLogin')}
                </Link>
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AuthLayout>
  );
}
