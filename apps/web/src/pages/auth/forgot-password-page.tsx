import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Mail } from 'lucide-react';
import { motion } from 'motion/react';
import { z } from 'zod';

import { authApi } from '@/api/endpoints/auth';
import { AuthHeader, AuthInputField, AuthLayout } from '@/components/common';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';

const forgotSchema = z.object({
  email: z.email({ message: 'auth.emailInvalid' }).min(1, 'auth.emailRequired'),
});

type ForgotFormData = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (data: ForgotFormData) => {
    setIsPending(true);
    try {
      await authApi.forgotPassword(data.email);
    } catch {
      // Always show success (anti-enumeration)
    } finally {
      setIsPending(false);
      setSent(true);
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
            <CardHeader className="pb-2 text-center">
              <CardTitle className="text-xl">{t('auth.forgotPasswordTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {sent ? (
                <div role="status" aria-live="polite" className="space-y-4 py-4 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                    <Mail className="h-6 w-6 text-primary" />
                  </div>
                  <p className="text-sm text-muted-foreground">{t('auth.forgotPasswordSent')}</p>
                </div>
              ) : (
                <>
                  <p className="text-center text-sm text-muted-foreground">
                    {t('auth.forgotPasswordDesc')}
                  </p>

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

                    <Button type="submit" className="w-full" variant="default" loading={isPending}>
                      {t('auth.sendResetLink')}
                    </Button>
                  </form>
                </>
              )}

              <p className="text-center text-sm">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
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
