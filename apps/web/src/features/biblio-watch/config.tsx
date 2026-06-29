import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { WatchAlert, WatchFrequency } from './types';
import { getFrequencyLabelKey } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BIBLIO WATCH CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

const FREQUENCY_BADGE: Record<WatchFrequency, 'secondary' | 'outline'> = {
  DAILY: 'secondary',
  WEEKLY: 'outline',
};

export function getWatchAlertColumns(_data: WatchAlert[], t: TFunction): ColumnDef<WatchAlert>[] {
  return [
    {
      key: 'name',
      header: t('biblioWatch.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'keywords',
      header: t('biblioWatch.keywords'),
      render: (_value, row) => {
        const kws = row.keywords;
        if (!kws?.length) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {kws.slice(0, 3).map((kw) => (
              <Badge key={kw} variant="outline" size="sm">
                {kw}
              </Badge>
            ))}
            {kws.length > 3 && (
              <span className="text-xs text-muted-foreground">+{kws.length - 3}</span>
            )}
          </div>
        );
      },
    },
    {
      key: 'frequency',
      header: t('biblioWatch.frequency'),
      width: '100px',
      render: (_value, row) => {
        const freq = row.frequency;
        return (
          <Badge variant={FREQUENCY_BADGE[freq]} size="sm">
            {t(getFrequencyLabelKey(freq))}
          </Badge>
        );
      },
    },
    {
      key: 'lastRunAt',
      header: t('biblioWatch.lastRun'),
      width: '130px',
      render: (_value, row) => {
        if (!row.lastRunAt) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm text-muted-foreground">{formatDate(row.lastRunAt)}</span>;
      },
    },
  ];
}

export function getWatchAlertCardConfig(t: TFunction): CardConfig<WatchAlert> {
  return {
    titleField: 'name',
    infoFields: [
      {
        key: 'frequency',
        label: t('biblioWatch.frequency'),
        render: (_value, row) => (
          <span className="text-xs text-muted-foreground">
            {t(getFrequencyLabelKey(row.frequency))}
          </span>
        ),
      },
      {
        key: 'lastRunAt',
        label: t('biblioWatch.lastRun'),
        render: (_value, row) => (
          <span className="text-xs text-muted-foreground">
            {row.lastRunAt
              ? new Date(row.lastRunAt).toLocaleDateString(undefined, {
                  day: '2-digit',
                  month: 'short',
                })
              : '—'}
          </span>
        ),
      },
    ],
  };
}

export function computeWatchAlertStats(data: WatchAlert[], t: TFunction): StatItem[] {
  const total = data.length;
  const daily = data.filter((a) => a.frequency === 'DAILY').length;
  const weekly = data.filter((a) => a.frequency === 'WEEKLY').length;

  return [
    { label: t('biblioWatch.stats.total'), value: total },
    { label: t('biblioWatch.stats.daily'), value: daily, color: 'default' },
    { label: t('biblioWatch.stats.weekly'), value: weekly, color: 'default' },
  ];
}
