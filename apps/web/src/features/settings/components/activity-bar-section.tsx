import { useTranslation } from 'react-i18next';
import {
  Check,
  LayoutGrid,
  type LucideIcon,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
  RotateCcw,
} from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { Label } from '@/components/ui';
import { toast } from '@/hooks';
import { cn } from '@/lib/utils';
import { type ActivityBarPosition, useActivityBarStore } from '@/stores';

import { ActivityBarItemRow } from './activity-bar-item-row';
import { ToggleRow } from './toggle-row';

// ─── Activity Bar Section ───

export function ActivityBarSection() {
  const { t } = useTranslation();
  const {
    activityBarVisible,
    toggleActivityBar,
    items: activityBarItems,
    setItemVisible,
    resetToDefaults: resetActivityBar,
    position: activityBarPosition,
    setPosition: setActivityBarPosition,
  } = useActivityBarStore();

  return (
    <FormSection
      id="activity-bar"
      title={t('settingsPage.activityBar')}
      description={t('settingsPage.activityBarDesc')}
      icon={LayoutGrid}
      delay={6}
    >
      <div className="space-y-4">
        {/* Toggle visibility */}
        <ToggleRow
          icon={<LayoutGrid className="h-4 w-4" />}
          label={t('settingsPage.showActivityBar')}
          description={t('settingsPage.showActivityBarDesc')}
          checked={activityBarVisible}
          onChange={toggleActivityBar}
        />

        {/* Position selector */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Label className="text-xs font-medium text-muted-foreground">
              {t('settingsPage.activityBarPosition')}
            </Label>
          </div>
          <div className="flex gap-1">
            {(
              [
                {
                  value: 'left',
                  icon: PanelLeft,
                  label: t('activityBar.positionLeft'),
                },
                {
                  value: 'top',
                  icon: PanelTop,
                  label: t('activityBar.positionTop'),
                },
                {
                  value: 'right',
                  icon: PanelRight,
                  label: t('activityBar.positionRight'),
                },
                {
                  value: 'bottom',
                  icon: PanelBottom,
                  label: t('activityBar.positionBottom'),
                },
              ] satisfies { value: ActivityBarPosition; icon: LucideIcon; label: string }[]
            ).map((opt) => {
              const Icon = opt.icon;
              const isSelected = activityBarPosition === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setActivityBarPosition(opt.value)}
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

        {/* Items visibility */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium text-muted-foreground">
              {t('settingsPage.activityBarItems')}
            </Label>
            <button
              onClick={() => {
                resetActivityBar();
                toast({ title: t('settingsPage.activityBarReset') });
              }}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              {t('settingsPage.resetDefaults')}
            </button>
          </div>
          {activityBarItems.map((item) => (
            <ActivityBarItemRow
              key={item.id}
              id={item.id}
              icon={item.icon}
              visible={item.visible}
              onToggle={() => setItemVisible(item.id, !item.visible)}
            />
          ))}
        </div>
      </div>
    </FormSection>
  );
}
