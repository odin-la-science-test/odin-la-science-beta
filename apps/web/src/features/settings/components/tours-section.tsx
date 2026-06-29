import { useTranslation } from 'react-i18next';
import { Route } from 'lucide-react';

import { preferencesApi } from '@/api';
import { FormSection } from '@/components/modules/shared';
import { useGuestGuard } from '@/hooks';
import { logger } from '@/lib/logger';
import { collectPreferences } from '@/lib/preferences-sync';
import { useAuthStore } from '@/stores/auth-store';
import { useTourStore } from '@/stores/tour-store';

const log = logger.tagged('tours-section');

// ─── Tours Section ───

export function ToursSection() {
  const { t } = useTranslation();
  const { completedTours, resetAll } = useTourStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { canWrite } = useGuestGuard();

  const handleReset = async () => {
    resetAll();

    // Push the reset to the server so it persists across devices
    if (isAuthenticated && canWrite) {
      try {
        const prefs = collectPreferences();
        await preferencesApi.update({
          preferencesJson: JSON.stringify(prefs),
          lastModified: new Date().toISOString(),
          version: 1,
        });
        log.info('Tours reset synced to server');
      } catch (err) {
        log.error('Failed to sync tour reset to server', err);
      }
    }
  };

  return (
    <FormSection
      id="tours"
      title={t('settingsPage.tours')}
      description={t('settingsPage.toursDesc')}
      icon={Route}
      delay={8}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <p className="text-sm text-muted-foreground">
              {t('settingsPage.toursCompleted', { count: completedTours.length })}
            </p>
          </div>
          <button
            onClick={() => void handleReset()}
            disabled={completedTours.length === 0}
            className="rounded-md bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
          >
            {t('settingsPage.toursReset')}
          </button>
        </div>
      </div>
    </FormSection>
  );
}
