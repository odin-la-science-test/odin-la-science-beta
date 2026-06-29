import { useTranslation } from 'react-i18next';

import { useWidgetSettings } from '@/hooks/use-widget-settings';
import type { WidgetSettingDef } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '@/stores/dashboard-store';

// ═══════════════════════════════════════════════════════════════════════════
// WIDGET SETTINGS PANEL — Generic settings UI for any widget
//
// Renders controls based on WidgetSettingDef[]:
//   - boolean → toggle switch
//   - select  → segmented control
//
// This component is rendered inside the widget's grid cell when the user
// clicks the settings gear in edit mode.
// ═══════════════════════════════════════════════════════════════════════════

interface WidgetSettingsPanelProps {
  widgetId: string;
  settings: WidgetSettingDef[];
}

export function WidgetSettingsPanel({ widgetId, settings }: Readonly<WidgetSettingsPanelProps>) {
  const { t } = useTranslation();
  const updateSetting = useDashboardStore((s) => s.updateWidgetSetting);
  const resolved = useWidgetSettings(widgetId, settings);

  if (settings.length === 0) return null;

  return (
    <div className="space-y-2 rounded-lg border border-border/50 glass-popover p-2 shadow-2xl">
      {settings.map((def) => (
        <div key={def.key} className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-muted-foreground">{t(def.labelKey)}</span>

          {def.type === 'boolean' && (
            <button
              type="button"
              role="switch"
              aria-checked={!!resolved[def.key]}
              aria-label={t(def.labelKey)}
              onClick={() => updateSetting(widgetId, def.key, !resolved[def.key])}
              className={cn(
                'relative h-[18px] w-8 shrink-0 rounded-full transition-colors duration-200',
                resolved[def.key] ? 'bg-primary' : 'bg-border',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 h-3.5 w-3.5 rounded-full bg-white transition-transform duration-200',
                  !!resolved[def.key] && 'translate-x-[14px]',
                )}
              />
            </button>
          )}

          {def.type === 'select' && (
            <div className="flex gap-0.5 rounded-md bg-muted/40 p-0.5">
              {def.options.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => updateSetting(widgetId, def.key, opt.value)}
                  className={cn(
                    'rounded px-2 py-0.5 text-[10px] font-medium transition-colors',
                    resolved[def.key] === opt.value
                      ? 'bg-primary/20 text-primary'
                      : 'text-muted-foreground/60 hover:text-muted-foreground',
                  )}
                >
                  {t(opt.labelKey)}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
