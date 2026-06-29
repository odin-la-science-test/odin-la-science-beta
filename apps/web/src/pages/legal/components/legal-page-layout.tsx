import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';

import { PageFooter, QuickSettings } from '@/components/common';
import { Button } from '@/components/ui';

interface LegalPageLayoutProps {
  titleKey: string;
  icon: LucideIcon;
  lastUpdateKey: string;
  draftNotice?: boolean;
  children: React.ReactNode;
}

export function LegalPageLayout({
  titleKey,
  icon: Icon,
  lastUpdateKey,
  draftNotice,
  children,
}: Readonly<LegalPageLayoutProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="relative flex min-h-screen flex-col">
      <QuickSettings />
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void navigate(-1)}
            className="mb-4 -ml-2 text-muted-foreground"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {t('common.back')}
          </Button>

          <div className="mb-3 flex items-center gap-3">
            <Icon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <h1 className="text-xl font-bold">{t(titleKey)}</h1>
          </div>
          <p className="text-xs text-muted-foreground">{t(lastUpdateKey)}</p>
          {draftNotice && (
            <p className="mt-1 text-xs text-amber-500/80 italic">{t('legal.terms.draftNotice')}</p>
          )}
        </motion.div>

        {/* Sections */}
        <div className="space-y-6">{children}</div>
      </div>

      <PageFooter />
    </div>
  );
}
