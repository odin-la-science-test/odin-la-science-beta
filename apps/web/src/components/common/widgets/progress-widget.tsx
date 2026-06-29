import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, Boxes, Flame, FlaskConical } from 'lucide-react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { registry } from '@/lib/module-registry/registry';
import { BADGE_DEFINITIONS, useProgressStore } from '@/stores/progress-store';

import { DashboardWidgetWrapper } from './widget-wrapper';

// ═══════════════════════════════════════════════════════════════════════════
// PROGRESS WIDGET — Shows learning progress overview on the dashboard
// ═══════════════════════════════════════════════════════════════════════════

function ProgressBar({ value, max }: Readonly<{ value: number; max: number }>) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div className="h-1.5 w-full rounded-full bg-muted/50">
      <div
        className="h-full rounded-full bg-foreground/40 transition-all duration-300 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function StatRow({
  icon,
  label,
  value,
}: Readonly<{ icon: React.ReactNode; label: string; value: number }>) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground/60">{icon}</span>
      <span className="flex-1 truncate text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-medium tabular-nums">{value}</span>
    </div>
  );
}

function TopModules({ entitiesByModule }: Readonly<{ entitiesByModule: Record<string, number> }>) {
  const { t } = useTranslation();
  const sorted = useMemo(() => {
    return Object.entries(entitiesByModule)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);
  }, [entitiesByModule]);

  if (sorted.length === 0) return null;

  return (
    <div className="ml-5.5 flex gap-2">
      {sorted.map(([moduleId, count]) => {
        // Labels come from the ModuleDefinition (translationKey), never the raw
        // registry id — Core conventions (resolve metadata via the registry).
        const def = registry.getById(moduleId);
        const label = def ? t(def.translationKey) : moduleId;
        return (
          <span key={moduleId} className="text-[10px] text-muted-foreground/60 tabular-nums">
            {label}: {count}
          </span>
        );
      })}
    </div>
  );
}

function BadgeIcon({ badgeId }: Readonly<{ badgeId: string }>) {
  const { t } = useTranslation();
  const def = BADGE_DEFINITIONS.find((b) => b.id === badgeId);
  if (!def) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-muted/50">
          <DynamicIcon
            name={def.icon}
            className="h-3.5 w-3.5 text-muted-foreground"
            strokeWidth={1.5}
          />
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">{t(def.labelKey)}</TooltipContent>
    </Tooltip>
  );
}

export function ProgressWidget() {
  const { t } = useTranslation();
  const modulesVisited = useProgressStore((s) => s.modulesVisited);
  const entitiesCreated = useProgressStore((s) => s.entitiesCreated);
  const identificationsRun = useProgressStore((s) => s.identificationsRun);
  const streak = useProgressStore((s) => s.streak);
  const entitiesByModule = useProgressStore((s) => s.entitiesByModule);
  const unlockedBadges = useProgressStore((s) => s.unlockedBadges);

  const totalModules = registry.size;
  const visitedCount = modulesVisited.size;

  const lastThreeBadges = useMemo(() => unlockedBadges.slice(-3), [unlockedBadges]);

  return (
    <DashboardWidgetWrapper>
      <div className="flex h-full flex-col gap-3 p-3">
        {/* Header + streak */}
        <div className="flex items-center gap-2 text-sm font-medium">
          <BarChart3 className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <span className="flex-1">{t('progress.widget.title')}</span>
          {streak > 0 && (
            <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
              <Flame className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="tabular-nums">{t('progress.widget.streak', { count: streak })}</span>
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-center gap-3">
          {/* Modules explored */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {t('progress.widget.modulesExplored')}
              </span>
              <span className="text-xs font-medium tabular-nums">
                {visitedCount} / {totalModules}
              </span>
            </div>
            <ProgressBar value={visitedCount} max={totalModules} />
          </div>

          {/* Entities created */}
          <StatRow
            icon={<Boxes className="h-3.5 w-3.5" strokeWidth={1.5} />}
            label={t('progress.widget.entitiesCreated')}
            value={entitiesCreated}
          />
          <TopModules entitiesByModule={entitiesByModule} />

          {/* Identifications */}
          <StatRow
            icon={<FlaskConical className="h-3.5 w-3.5" strokeWidth={1.5} />}
            label={t('progress.widget.identifications')}
            value={identificationsRun}
          />
        </div>

        {/* Badges */}
        {lastThreeBadges.length > 0 && (
          <div className="flex items-center gap-2 border-t border-border/30 pt-1">
            <span className="text-[10px] tracking-wider text-muted-foreground/60 uppercase">
              {t('progress.widget.badges')}
            </span>
            <div className="flex gap-1">
              {lastThreeBadges.map((id) => (
                <BadgeIcon key={id} badgeId={id} />
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardWidgetWrapper>
  );
}
