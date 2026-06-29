import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';

import { Badge } from '@/components/modules/shared/badge';
import { EmptyState } from '@/components/modules/shared/empty-state';
import { LoadingState } from '@/components/modules/shared/loading-state';
import { Card } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

import { useReadiness } from '../hooks';
import { type ReadinessAxis, readinessStatusLabelKey, readinessStatusVariant } from '../types';

// Score band → bar colour. Semantic tokens only (never the brand accent for a
// data state). Below full coverage is never green — the AgDR-LOCAL-0040 trip-wire.
function scoreBarClass(score: number): string {
  if (score >= 80) return 'bg-success';
  if (score >= 50) return 'bg-warning';
  return 'bg-destructive';
}

function AxisRow({ axis }: { readonly axis: ReadinessAxis }) {
  const { t } = useTranslation();
  return (
    <Card variant="outline" className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{axis.label}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{axis.detail}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {axis.score !== null && (
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {axis.score}%
            </span>
          )}
          <Badge variant={readinessStatusVariant(axis.status)} size="sm">
            {t(readinessStatusLabelKey(axis.status))}
          </Badge>
        </div>
      </div>
      {axis.clauseRefs.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {axis.clauseRefs.map((ref) => (
            <span
              key={ref}
              className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              {ref}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}

export function ReadinessPanel() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useReadiness();

  if (isLoading) return <LoadingState message={t('inspection.readiness.loading')} theme="hugin" />;
  if (isError || !data) {
    return <EmptyState icon={ShieldAlert} title={t('inspection.readiness.error')} />;
  }

  const measured = data.axes.filter((a) => a.score !== null).length;

  return (
    <div className="space-y-4">
      {/* Score header */}
      <Card variant="elevated" className="p-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              {t('inspection.readiness.scoreLabel')}
            </p>
            <p className="mt-1 flex items-baseline gap-1">
              <span className="text-5xl font-bold text-foreground tabular-nums">{data.score}</span>
              <span className="text-lg text-muted-foreground">
                {t('inspection.readiness.outOf', { max: 100 })}
              </span>
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>{t('inspection.readiness.measuredAxes', { measured, total: data.axes.length })}</p>
            <p className="mt-0.5">
              {t('inspection.readiness.computedAt', { at: formatDateTime(data.computedAt) })}
            </p>
          </div>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn('h-full rounded-full transition-all', scoreBarClass(data.score))}
            style={{ width: `${data.score}%` }}
          />
        </div>
      </Card>

      {/* Mandatory non-certification disclaimer (over-claim trip-wire). */}
      <div className="flex gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
        <p className="text-xs leading-relaxed text-foreground">{data.disclaimer}</p>
      </div>

      {/* Per-axis breakdown */}
      <div className="space-y-3">
        {data.axes.map((axis) => (
          <AxisRow key={axis.key} axis={axis} />
        ))}
      </div>
    </div>
  );
}
