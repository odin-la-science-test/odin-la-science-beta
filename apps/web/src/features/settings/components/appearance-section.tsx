import { useTranslation } from 'react-i18next';
import {
  Blend,
  CircleDot,
  Droplets,
  Layout,
  Monitor,
  Moon,
  MoonStar,
  Palette,
  Sparkles,
  Sun,
  SunMoon,
} from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { Label } from '@/components/ui';
import { getCurrentFamily, getFamilies } from '@/lib/theme-presets';
import { cn } from '@/lib/utils';
import { useThemeStore, useWorkspaceStore } from '@/stores';
import type { LayoutMode } from '@/stores/workspace-store';

import { FamilyCard } from './family-card';

// ─── Appearance Section ───

const MODE_LABELS: Record<'dark' | 'dim' | 'light' | 'onyx', string> = {
  dark: 'settingsPage.modeDark',
  dim: 'settingsPage.modeDim',
  light: 'settingsPage.modeLight',
  onyx: 'settingsPage.modeOnyx',
};

const MODE_ICONS = { dark: Moon, dim: SunMoon, light: Sun, onyx: MoonStar } as const;

const LAYOUT_MODES: { id: LayoutMode; labelKey: string; descKey: string; icon: typeof Layout }[] = [
  {
    id: 'classic',
    labelKey: 'settingsPage.layoutClassic',
    descKey: 'settingsPage.layoutClassicDesc',
    icon: Layout,
  },
  {
    id: 'ide',
    labelKey: 'settingsPage.layoutIde',
    descKey: 'settingsPage.layoutIdeDesc',
    icon: Monitor,
  },
];

export function AppearanceSection() {
  const { t } = useTranslation();
  const {
    themePreset,
    theme,
    setMode,
    setFamily,
    intensity,
    setIntensity,
    followSystem,
    setFollowSystem,
  } = useThemeStore();
  const { layoutMode, setLayoutMode } = useWorkspaceStore();

  const activeFamilyId = getCurrentFamily(themePreset).id;

  return (
    <FormSection
      id="appearance"
      title={t('settingsPage.appearance')}
      description={t('settingsPage.appearanceDesc')}
      icon={Palette}
      delay={0}
    >
      <div className="space-y-5">
        {/* Layout Mode */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Layout className="h-3.5 w-3.5 text-muted-foreground" />
            <Label className="text-xs font-medium text-muted-foreground">
              {t('settingsPage.layoutMode')}
            </Label>
          </div>
          <p className="text-xs text-muted-foreground/70">{t('settingsPage.layoutModeDesc')}</p>
          <div className="grid grid-cols-2 gap-2">
            {LAYOUT_MODES.map((mode) => {
              const Icon = mode.icon;
              const isActive = layoutMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => setLayoutMode(mode.id)}
                  aria-pressed={isActive}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border p-3 text-left transition-colors',
                    isActive
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  )}
                >
                  <Icon className={cn('h-5 w-5 shrink-0', isActive && 'text-primary')} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{t(mode.labelKey)}</div>
                    <div className="truncate text-xs text-muted-foreground/70">
                      {t(mode.descKey)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Brightness Mode */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Sun className="h-3.5 w-3.5 text-muted-foreground" />
            <Label className="text-xs font-medium text-muted-foreground">
              {t('settingsPage.brightnessMode')}
            </Label>
          </div>
          <div className="flex w-fit gap-1 rounded-lg bg-muted/50 p-0.5">
            {/* AgDR-0038 — "System" (auto-follow OS) as a first-class selectable mode. */}
            <button
              key="system"
              onClick={() => setFollowSystem(true)}
              aria-pressed={followSystem}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                followSystem
                  ? 'bg-primary/10 text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Monitor className="h-3.5 w-3.5" />
              {t('settingsPage.modeSystem')}
            </button>
            {(['dark', 'dim', 'light', 'onyx'] as const).map((m) => {
              const isActive = !followSystem && theme === m;
              const Icon = MODE_ICONS[m];
              return (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  aria-pressed={isActive}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                    isActive
                      ? 'bg-primary/10 text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t(MODE_LABELS[m])}
                </button>
              );
            })}
          </div>
        </div>

        {/* Color Intensity */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Blend className="h-3.5 w-3.5 text-muted-foreground" />
            <Label className="text-xs font-medium text-muted-foreground">
              {t('settingsPage.colorIntensity')}
            </Label>
          </div>
          <div className="flex w-fit gap-1 rounded-lg bg-muted/50 p-0.5">
            {[
              { id: 'vivid' as const, labelKey: 'settingsPage.intensityVivid', Icon: Palette },
              { id: 'subtle' as const, labelKey: 'settingsPage.intensitySubtle', Icon: Droplets },
              {
                id: 'neutral' as const,
                labelKey: 'settingsPage.intensityNeutral',
                Icon: CircleDot,
              },
            ].map(({ id, labelKey, Icon }) => {
              const isActive = intensity === id;
              return (
                <button
                  key={id}
                  onClick={() => setIntensity(id)}
                  aria-pressed={isActive}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                    isActive
                      ? 'bg-primary/10 text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t(labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme Color Families */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
            <Label className="text-xs font-medium text-muted-foreground">
              {t('settingsPage.colorFamily')}
            </Label>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {getFamilies().map((family) => (
              <FamilyCard
                key={family.id}
                family={family}
                active={activeFamilyId === family.id}
                onClick={() => setFamily(family.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </FormSection>
  );
}
