import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { LayoutGrid, Search } from 'lucide-react';

import { Button } from '@/components/ui';
import { useCommandPaletteStore } from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// WORKSPACE PAGE - Empty state displayed in the shell when no tab is open
// ═══════════════════════════════════════════════════════════════════════════

export function WorkspacePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { open: openCommandPalette } = useCommandPaletteStore();

  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex max-w-sm flex-col items-center gap-6 px-6 text-center">
        {/* Icon */}
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <LayoutGrid className="h-8 w-8" />
        </div>

        {/* Text */}
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">{t('workspacePage.title')}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t('workspacePage.description')}
          </p>
        </div>

        {/* Actions */}
        <div data-tour="workspace-actions" className="flex items-center gap-3">
          <Button variant="default" size="sm" onClick={() => openCommandPalette()}>
            <Search className="mr-2 h-4 w-4" />
            {t('workspacePage.openPalette')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => void navigate('/')}>
            {t('workspacePage.goHome')}
          </Button>
        </div>

        {/* Shortcut hint */}
        <p className="text-xs text-muted-foreground/60">{t('workspacePage.hint')}</p>
      </div>
    </div>
  );
}
