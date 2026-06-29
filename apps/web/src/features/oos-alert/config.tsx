import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { OutOfSpecAlert } from './types';
import { getOosStatusLabelKey, OOS_STATUS_BADGE_VARIANT } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// OOS ALERT CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

function isOutOfRange(alert: OutOfSpecAlert): boolean {
  const { actualValue, expectedMin, expectedMax } = alert;
  if (expectedMin != null && actualValue < expectedMin) return true;
  if (expectedMax != null && actualValue > expectedMax) return true;
  return false;
}

// ─── Table Columns ───

export function getAlertColumns(
  _data: OutOfSpecAlert[],
  t: TFunction,
): ColumnDef<OutOfSpecAlert>[] {
  return [
    {
      key: 'parameter',
      header: t('oosAlert.columns.parameter'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.parameter}</span>,
    },
    {
      key: 'sourceModule',
      header: t('oosAlert.columns.sourceModule'),
      width: '120px',
      render: (_value, row) => (
        <Badge variant="outline" size="sm">
          {row.sourceModule}
        </Badge>
      ),
    },
    {
      key: 'actualValue',
      header: t('oosAlert.columns.actualValue'),
      width: '110px',
      sortable: true,
      render: (_value, row) => {
        const outOfRange = isOutOfRange(row);
        return (
          <span
            className={
              outOfRange ? 'font-medium text-destructive' : 'text-sm text-muted-foreground'
            }
          >
            {row.actualValue}
          </span>
        );
      },
    },
    {
      key: 'expectedMin',
      header: t('oosAlert.columns.expectedMin'),
      width: '90px',
      render: (_value, row) => {
        if (row.expectedMin == null) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm text-muted-foreground">{row.expectedMin}</span>;
      },
    },
    {
      key: 'expectedMax',
      header: t('oosAlert.columns.expectedMax'),
      width: '90px',
      render: (_value, row) => {
        if (row.expectedMax == null) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm text-muted-foreground">{row.expectedMax}</span>;
      },
    },
    {
      key: 'status',
      header: t('oosAlert.columns.status'),
      width: '130px',
      render: (_value, row) => (
        <Badge variant={OOS_STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getOosStatusLabelKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'detectedAt',
      header: t('oosAlert.columns.detectedAt'),
      sortable: true,
      width: '130px',
      render: (_value, row) => {
        const dateStr = row.detectedAt;
        if (!dateStr) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm text-muted-foreground">{formatDate(dateStr)}</span>;
      },
    },
  ];
}

// ─── Filter Configuration ───

/** Hook that builds filters: status (enum, static with default on OPEN) */
export function useAlertFilters(): FilterConfig[] {
  const { t } = useTranslation();

  return [
    {
      key: 'status',
      label: t('oosAlert.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'OPEN', label: t('oosAlert.status.OPEN') },
        { value: 'INVESTIGATED', label: t('oosAlert.status.INVESTIGATED') },
        { value: 'RESOLVED', label: t('oosAlert.status.RESOLVED') },
      ],
    },
  ];
}

// ─── Stats Computation ───

export function computeAlertStats(data: OutOfSpecAlert[], t: TFunction): StatItem[] {
  const total = data.length;
  const openCount = data.filter((a) => a.status === 'OPEN').length;
  const investigatedCount = data.filter((a) => a.status === 'INVESTIGATED').length;
  const resolvedCount = data.filter((a) => a.status === 'RESOLVED').length;

  return [
    { label: t('oosAlert.stats.total'), value: total },
    {
      label: t('oosAlert.stats.open'),
      value: openCount,
      color: openCount > 0 ? 'destructive' : 'default',
    },
    { label: t('oosAlert.stats.investigated'), value: investigatedCount, color: 'default' },
    { label: t('oosAlert.stats.resolved'), value: resolvedCount, color: 'default' },
  ];
}
