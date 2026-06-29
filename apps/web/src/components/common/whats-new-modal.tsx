import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Newspaper } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { APP_VERSION } from '@/lib/app-version';
import { logger } from '@/lib/logger';
import { useWhatsNewStore } from '@/stores/whats-new-store';

import { WhatsNewContent } from './whats-new-content';

// ═══════════════════════════════════════════════════════════════════════════
// WHATS NEW MODAL — Auto-shows once per version on app load
//
// Reads its open/close state from useWhatsNewStore (persisted).
// Render at root level (app-shell.tsx) — it self-triggers via useEffect.
// Uses the shared Base UI Dialog for role/aria-modal/focus-trap/Escape.
// ═══════════════════════════════════════════════════════════════════════════

export function WhatsNewModal() {
  const { t } = useTranslation();
  const { isOpen, open, close, shouldShow } = useWhatsNewStore();

  useEffect(() => {
    if (shouldShow()) {
      logger.debug('[whats-new] New version detected, showing modal');
      open();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- mount-only: version check must run once on startup, not on every render

  return (
    <Dialog open={isOpen} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Newspaper className="h-5 w-5" strokeWidth={1.5} />
            {t('whatsNew.title', { version: APP_VERSION })}
          </DialogTitle>
          <DialogDescription>{t('whatsNew.description')}</DialogDescription>
        </DialogHeader>

        <WhatsNewContent />

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t('whatsNew.dismiss')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
