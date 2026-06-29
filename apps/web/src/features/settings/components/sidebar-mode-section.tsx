import { useTranslation } from 'react-i18next';
import { Check, Layers, type LucideIcon, PanelLeft, PanelRight } from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { Label } from '@/components/ui';
import { cn } from '@/lib/utils';
import { type SidebarMode, useSidebarModeStore } from '@/stores/sidebar-mode-store';

// ─── Sidebar Mode Section ───

export function SidebarModeSection() {
  const { t } = useTranslation();
  const {
    primaryMode: primarySidebarMode,
    secondaryMode: secondarySidebarMode,
    setPrimaryMode: setPrimarySidebarMode,
    setSecondaryMode: setSecondarySidebarMode,
  } = useSidebarModeStore();

  return (
    <FormSection
      id="sidebar-mode"
      title={t('settingsPage.sidebarMode')}
      description={t('settingsPage.sidebarModeDesc')}
      icon={Layers}
      delay={5.65}
    >
      {/* Primary sidebar mode */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <PanelLeft className="h-4 w-4 text-muted-foreground" />
          <Label className="text-xs font-medium text-muted-foreground">
            {t('settingsPage.primarySidebarMode')}
          </Label>
        </div>
        <p className="mb-2 text-xs text-muted-foreground/60">
          {t('settingsPage.primarySidebarModeDesc')}
        </p>
        <div className="flex gap-1">
          {(
            [
              {
                value: 'dock',
                icon: PanelLeft,
                label: t('settingsPage.sidebarModeDock'),
              },
              {
                value: 'overlay',
                icon: Layers,
                label: t('settingsPage.sidebarModeOverlay'),
              },
            ] satisfies { value: SidebarMode; icon: LucideIcon; label: string }[]
          ).map((opt) => {
            const Icon = opt.icon;
            const isSelected = primarySidebarMode === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setPrimarySidebarMode(opt.value)}
                className={cn(
                  'flex min-w-[72px] flex-col items-center gap-2 rounded-lg p-3 transition-all duration-150',
                  isSelected
                    ? 'bg-primary/10 text-foreground'
                    : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="text-xs font-medium">{opt.label}</span>
                {isSelected && <Check className={'h-3 w-3 system-check'} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary sidebar mode */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <PanelRight className="h-4 w-4 text-muted-foreground" />
          <Label className="text-xs font-medium text-muted-foreground">
            {t('settingsPage.secondarySidebarMode')}
          </Label>
        </div>
        <p className="mb-2 text-xs text-muted-foreground/60">
          {t('settingsPage.secondarySidebarModeDesc')}
        </p>
        <div className="flex gap-1">
          {(
            [
              {
                value: 'dock',
                icon: PanelRight,
                label: t('settingsPage.sidebarModeDock'),
              },
              {
                value: 'overlay',
                icon: Layers,
                label: t('settingsPage.sidebarModeOverlay'),
              },
            ] satisfies { value: SidebarMode; icon: LucideIcon; label: string }[]
          ).map((opt) => {
            const Icon = opt.icon;
            const isSelected = secondarySidebarMode === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setSecondarySidebarMode(opt.value)}
                className={cn(
                  'flex min-w-[72px] flex-col items-center gap-2 rounded-lg p-3 transition-all duration-150',
                  isSelected
                    ? 'bg-primary/10 text-foreground'
                    : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="text-xs font-medium">{opt.label}</span>
                {isSelected && <Check className={'h-3 w-3 system-check'} />}
              </button>
            );
          })}
        </div>
      </div>
    </FormSection>
  );
}
