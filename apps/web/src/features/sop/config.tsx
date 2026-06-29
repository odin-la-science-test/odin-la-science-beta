import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { useLabels } from '@/hooks/use-labels';

import type { StandardProcedure } from './types';
import { getSopStatusLabelKey, SOP_STATUS_BADGE_VARIANT } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SOP CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

function isReviewOverdue(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

// ─── Table Columns ───

export function getProcedureColumns(
  _data: StandardProcedure[],
  t: TFunction,
): ColumnDef<StandardProcedure>[] {
  return [
    {
      key: 'title',
      header: t('sop.columns.title'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.title}</span>,
    },
    {
      key: 'version',
      header: t('sop.columns.version'),
      width: '80px',
      render: (_value, row) => (
        // eslint-disable-next-line i18next/no-literal-string -- "v" prefix is a universal version convention, not UI text
        <span className="text-sm text-muted-foreground">v{row.version}</span>
      ),
    },
    {
      key: 'category',
      header: t('sop.columns.category'),
      width: '140px',
      render: (_value, row) => {
        if (!row.category) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="outline" size="sm">
            {row.category}
          </Badge>
        );
      },
    },
    {
      key: 'status',
      header: t('sop.columns.status'),
      width: '120px',
      render: (_value, row) => (
        <Badge variant={SOP_STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getSopStatusLabelKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'effectiveDate',
      header: t('sop.columns.effectiveDate'),
      sortable: true,
      width: '130px',
      render: (_value, row) => {
        const dateStr = row.effectiveDate;
        if (!dateStr) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="text-sm text-muted-foreground">
            {new Date(dateStr).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        );
      },
    },
    {
      key: 'reviewDate',
      header: t('sop.columns.reviewDate'),
      sortable: true,
      width: '130px',
      render: (_value, row) => {
        const dateStr = row.reviewDate;
        if (!dateStr) return <span className="text-muted-foreground">—</span>;
        const overdue = isReviewOverdue(dateStr);
        return (
          <span
            className={
              overdue ? 'text-sm font-medium text-warning' : 'text-sm text-muted-foreground'
            }
          >
            {new Date(dateStr).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
            {overdue && ` (${t('sop.overdue')})`}
          </span>
        );
      },
    },
  ];
}

// ─── Filter Configuration ───

/** Hook that builds filters: status (enum, static) + category (labels, dynamic) */
export function useProcedureFilters(): FilterConfig[] {
  const { t } = useTranslation();
  const { data: categoryLabels } = useLabels('sop', 'CATEGORY');

  return [
    {
      key: 'status',
      label: t('sop.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'DRAFT', label: t('sop.status.DRAFT') },
        { value: 'ACTIVE', label: t('sop.status.ACTIVE') },
        { value: 'ARCHIVED', label: t('sop.status.ARCHIVED') },
      ],
    },
    {
      key: 'category',
      label: t('sop.filters.category'),
      type: 'multi-select',
      options: (categoryLabels ?? []).map((l) => ({ value: l.value, label: l.value })),
    },
  ];
}

// ─── Stats Computation ───

export function computeProcedureStats(data: StandardProcedure[], t: TFunction): StatItem[] {
  const total = data.length;
  const activeCount = data.filter((p) => p.status === 'ACTIVE').length;
  const reviewDueCount = data.filter((p) => isReviewOverdue(p.reviewDate)).length;

  return [
    { label: t('sop.stats.total'), value: total },
    { label: t('sop.stats.active'), value: activeCount, color: 'default' },
    {
      label: t('sop.stats.reviewDue'),
      value: reviewDueCount,
      color: reviewDueCount > 0 ? 'warning' : 'default',
      trend: reviewDueCount > 0 ? { value: reviewDueCount, direction: 'up' } : undefined,
    },
  ];
}
