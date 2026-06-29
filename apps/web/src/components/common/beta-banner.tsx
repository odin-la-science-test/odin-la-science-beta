import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlaskConical } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { Button } from '@/components/ui';
import { IS_BETA } from '@/lib/app-version';

const STORAGE_KEY = 'ols-beta-banner-dismissed';

export function BetaBanner() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (!IS_BETA || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // localStorage unavailable
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="overflow-hidden"
      >
        <div className="border-b border-warning/20 bg-warning/10 px-4 py-2.5">
          <div className="mx-auto flex max-w-5xl items-start gap-3">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-warning">{t('beta.bannerTitle')}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t('beta.bannerDescription')}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className="h-7 shrink-0 px-2 text-xs text-warning hover:bg-warning/10 hover:text-warning/80"
            >
              {t('beta.bannerDismiss')}
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
