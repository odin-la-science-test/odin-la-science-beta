import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle, Loader2, XCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { z } from 'zod';

import { authApi } from '@/api/endpoints/auth';
import { AuthHeader, AuthInputField, AuthLayout } from '@/components/common';
import { Button, Card, CardContent } from '@/components/ui';
import { toast } from '@/hooks';

const resendSchema = z.object({
  email: z.email({ message: 'auth.emailInvalid' }).min(1, 'auth.emailRequired'),
});

type ResendFormData = z.infer<typeof resendSchema>;

export function VerifyEmailPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  // AgDR-0188 tokens are single-use; guard against the StrictMode double-invoke
  // (dev) so the first call's success is not clobbered by the second's rejection.
  const processed = useRef(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResendFormData>({
    resolver: zodResolver(resendSchema),
  });

  useEffect(() => {
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sets status from token verification result
      setStatus('error');
      return;
    }
    if (processed.current) return;
    processed.current = true;

    authApi
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setTimeout(() => void navigate('/'), 3000);
      })
      .catch(() => setStatus('error'));
  }, [token, navigate]);

  const handleResend = async (data: ResendFormData) => {
    setResending(true);
    try {
      await authApi.resendVerification(data.email);
      // Anti-enumeration: confirm generically without revealing whether the
      // address exists or is already verified.
      setResent(true);
    } catch {
      toast({ title: t('common.networkError'), variant: 'destructive' });
    } finally {
      setResending(false);
    }
  };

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
            <CardContent className="space-y-4 py-8 text-center">
              {status === 'loading' && (
                <>
                  <Loader2
                    className="mx-auto h-12 w-12 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <p className="text-sm text-muted-foreground">{t('auth.verifyEmailLoading')}</p>
                </>
              )}

              {status === 'success' && (
                <>
                  <CheckCircle className="mx-auto h-12 w-12 text-emerald-500" aria-hidden="true" />
                  <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
                    {t('auth.verifyEmailSuccess')}
                  </p>
                </>
              )}

              {status === 'error' && (
                <>
                  <XCircle className="mx-auto h-12 w-12 text-destructive" aria-hidden="true" />
                  <p role="alert" aria-live="assertive" className="text-sm text-muted-foreground">
                    {t('auth.verifyEmailExpired')}
                  </p>

                  {resent ? (
                    <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
                      {t('auth.verifyEmailResendSent')}
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => void handleSubmit(handleResend)(e)}
                      className="space-y-3 text-left"
                    >
                      <AuthInputField
                        id="resend-email"
                        type="email"
                        label={t('auth.email')}
                        placeholder={t('auth.emailPlaceholder')}
                        autoComplete="email"
                        register={register('email')}
                        error={errors.email ? t(errors.email.message ?? '') : undefined}
                        labelClassName="text-sm font-medium"
                        errorClassName="mt-1"
                      />
                      <Button type="submit" variant="outline" size="sm" loading={resending}>
                        {t('auth.verifyEmailResend')}
                      </Button>
                    </form>
                  )}
                </>
              )}

              <Link
                to="/login"
                className="inline-block text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {t('auth.backToLogin')}
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AuthLayout>
  );
}
