import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { Sparkles } from '@/components/ui/sparkles';

import { BetaBadge } from './beta-badge';
import { Logo } from './logo';
import { PageFooter } from './page-footer';
import { QuickSettings } from './quick-settings';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: Readonly<AuthLayoutProps>) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Sparkles density="subtle" />

      <QuickSettings />

      <main className="relative z-10 flex w-full flex-1 flex-col items-center justify-center p-4 sm:p-6 md:p-8">
        {children}
      </main>

      <PageFooter className="relative z-10" />
    </div>
  );
}

export function AuthHeader({
  showLogo = true,
  title,
  subtitle,
  compact = false,
}: Readonly<{
  showLogo?: boolean;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}>) {
  const { t } = useTranslation();

  return (
    <motion.div
      className={compact ? 'mb-4 text-center' : 'mb-8 text-center'}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      {showLogo && (
        <Logo size={compact ? 64 : 100} className={compact ? 'mx-auto mb-3' : 'mx-auto mb-6'} />
      )}
      <h1
        className={`flex items-center justify-center gap-2 font-bold tracking-tight brand-title ${compact ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}
      >
        {title ?? t('common.appName')}
        <BetaBadge className="text-[10px]" />
      </h1>
      {subtitle && (
        <p
          className={`text-muted-foreground ${compact ? 'mt-1 text-sm' : 'mt-2 text-sm sm:text-base'}`}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
