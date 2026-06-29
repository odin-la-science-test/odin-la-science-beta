import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge, ModuleLink } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { formatDateTime } from '@/lib/format';

import type { Reservation } from './types';
import { getReservationStatusLabelKey, RESERVATION_STATUS_BADGE_VARIANT } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Table Columns ───

export function getReservationColumns(
  _data: Reservation[],
  t: TFunction,
): ColumnDef<Reservation>[] {
  return [
    {
      key: 'equipmentName',
      header: t('reservation.columns.equipment'),
      sortable: true,
      render: (_value, row) => {
        if (!row.equipmentName) return <span className="text-muted-foreground">—</span>;
        return (
          <ModuleLink to="/lab/equipment" entityId={row.equipmentId}>
            {row.equipmentName}
          </ModuleLink>
        );
      },
    },
    {
      key: 'startDate',
      header: t('reservation.columns.startDate'),
      sortable: true,
      width: '170px',
      render: (_value, row) => <span className="text-sm">{formatDateTime(row.startDate)}</span>,
    },
    {
      key: 'endDate',
      header: t('reservation.columns.endDate'),
      sortable: true,
      width: '170px',
      render: (_value, row) => <span className="text-sm">{formatDateTime(row.endDate)}</span>,
    },
    {
      key: 'status',
      header: t('reservation.columns.status'),
      width: '120px',
      render: (_value, row) => (
        <Badge variant={RESERVATION_STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getReservationStatusLabelKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'purpose',
      header: t('reservation.columns.purpose'),
      width: '200px',
      render: (_value, row) => {
        if (!row.purpose) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{row.purpose}</span>;
      },
    },
  ];
}

// ─── Filter Configuration ───

/** Hook that builds filters: status (enum, static, with default) */
export function useReservationFilters(): FilterConfig[] {
  const { t } = useTranslation();

  return [
    {
      key: 'status',
      label: t('reservation.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'PENDING', label: t('reservation.status.PENDING') },
        { value: 'CONFIRMED', label: t('reservation.status.CONFIRMED') },
        { value: 'CANCELLED', label: t('reservation.status.CANCELLED') },
      ],
      defaultValue: ['PENDING', 'CONFIRMED'],
    },
  ];
}

// ─── Stats Computation ───

export function computeReservationStats(data: Reservation[], t: TFunction): StatItem[] {
  const total = data.length;
  const pendingCount = data.filter((r) => r.status === 'PENDING').length;
  const confirmedCount = data.filter((r) => r.status === 'CONFIRMED').length;

  return [
    { label: t('reservation.stats.total'), value: total },
    {
      label: t('reservation.stats.pending'),
      value: pendingCount,
      color: pendingCount > 0 ? 'warning' : 'default',
    },
    { label: t('reservation.stats.confirmed'), value: confirmedCount, color: 'default' },
  ];
}
