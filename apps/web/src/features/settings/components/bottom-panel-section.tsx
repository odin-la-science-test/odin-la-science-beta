import { useTranslation } from 'react-i18next';
import {
  Activity,
  AlignVerticalJustifyCenter,
  Check,
  type LucideIcon,
  PanelBottomClose,
  PanelLeft,
  PanelRight,
} from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { Label } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { BottomPanelAlignment } from '@/stores/bottom-panel-store';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';

import { ToggleRow } from './toggle-row';

// ─── Bottom Panel Section ───

export function BottomPanelSection() {
  const { t } = useTranslation();
  const {
    visible: bottomPanelVisible,
    toggleVisible: toggleBottomPanel,
    alignment: panelAlignment,
    setAlignment: setPanelAlignment,
  } = useBottomPanelStore();

  return (
    <FormSection
      id="bottom-panel"
      title={t('settingsPage.bottomPanel')}
      description={t('settingsPage.bottomPanelDesc')}
      icon={Activity}
      delay={5.7}
    >
      <ToggleRow
        icon={<Activity className="h-4 w-4" />}
        label={t('settingsPage.showBottomPanel')}
        description={t('settingsPage.showBottomPanelDesc')}
        checked={bottomPanelVisible}
        onChange={toggleBottomPanel}
      />

      {/* Alignment selector */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Label className="text-xs font-medium text-muted-foreground">
            {t('settingsPage.panelAlignment')}
          </Label>
        </div>
        <div className="flex gap-1">
          {(
            [
              {
                value: 'center',
                icon: PanelBottomClose,
                label: t('bottomPanel.alignCenter'),
              },
              {
                value: 'left',
                icon: PanelLeft,
                label: t('bottomPanel.alignLeft'),
              },
              {
                value: 'right',
                icon: PanelRight,
                label: t('bottomPanel.alignRight'),
              },
              {
                value: 'justify',
                icon: AlignVerticalJustifyCenter,
                label: t('bottomPanel.alignJustify'),
              },
            ] satisfies { value: BottomPanelAlignment; icon: LucideIcon; label: string }[]
          ).map((opt) => {
            const Icon = opt.icon;
            const isSelected = panelAlignment === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setPanelAlignment(opt.value)}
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
