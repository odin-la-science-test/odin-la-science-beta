import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';

import type { QualityValidation } from './types';
import { getValidationStatusLabelKey, VALIDATION_STATUS_BADGE_VARIANT } from './types';

// ===============================================================================
// VALIDATION CONFIG - Module configuration for collection layout
// ===============================================================================

// --- Table Columns ---

export function getValidationColumns(
  _data: QualityValidation[],
  t: TFunction,
): ColumnDef<QualityValidation>[] {
  return [
    {
      key: 'sourceModule',
      header: t('validation.columns.sourceModule'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.sourceModule}</span>,
    },
    {
      key: 'entityId',
      header: t('validation.columns.entityId'),
      width: '80px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">#{row.entityId}</span>
      ),
    },
    {
      key: 'status',
      header: t('validation.columns.status'),
      width: '120px',
      render: (_value, row) => (
        <Badge variant={VALIDATION_STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getValidationStatusLabelKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'submittedBy',
      header: t('validation.columns.submittedBy'),
      width: '180px',
      render: (_value, row) => (
        <span className="truncate text-sm text-muted-foreground">{row.submittedBy}</span>
      ),
    },
    {
      key: 'validatedBy',
      header: t('validation.columns.validatedBy'),
      width: '180px',
      render: (_value, row) => {
        if (!row.validatedBy) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm text-muted-foreground">{row.validatedBy}</span>;
      },
    },
    {
      key: 'createdAt',
      header: t('validation.columns.createdAt'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.createdAt).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];
}

// --- Filter Configuration ---

/** Hook that builds filters: status (enum, static) with default PENDING */
export function useValidationFilters(): FilterConfig[] {
  const { t } = useTranslation();

  return [
    {
      key: 'status',
      label: t('validation.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'PENDING', label: t('validation.status.PENDING') },
        { value: 'APPROVED', label: t('validation.status.APPROVED') },
        { value: 'REJECTED', label: t('validation.status.REJECTED') },
      ],
    },
  ];
}

// --- Stats Computation ---

export function computeValidationStats(data: QualityValidation[], t: TFunction): StatItem[] {
  const total = data.length;
  const pendingCount = data.filter((v) => v.status === 'PENDING').length;
  const approvedCount = data.filter((v) => v.status === 'APPROVED').length;
  const rejectedCount = data.filter((v) => v.status === 'REJECTED').length;

  return [
    { label: t('validation.stats.total'), value: total },
    {
      label: t('validation.stats.pending'),
      value: pendingCount,
      color: pendingCount > 0 ? 'warning' : 'default',
    },
    { label: t('validation.stats.approved'), value: approvedCount, color: 'default' },
    { label: t('validation.stats.rejected'), value: rejectedCount, color: 'default' },
  ];
}
