import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { Meeting, MeetingStatus } from './types';
import { getMeetingStatusLabelKey } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MEETING CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

export const STATUS_BADGE_VARIANT: Record<
  MeetingStatus,
  'outline' | 'warning' | 'success' | 'destructive'
> = {
  SCHEDULED: 'outline',
  IN_PROGRESS: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
};

export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

// ─── Table Columns ───

export function getMeetingColumns(_data: Meeting[], t: TFunction): ColumnDef<Meeting>[] {
  return [
    {
      key: 'title',
      header: t('meeting.columns.title'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.title}</span>,
    },
    {
      key: 'date',
      header: t('meeting.columns.date'),
      sortable: true,
      width: '120px',
      render: (_value, row) => {
        const dateStr = row.date;
        return <span className="text-sm text-muted-foreground">{formatDate(dateStr)}</span>;
      },
    },
    {
      key: 'startTime',
      header: t('meeting.columns.startTime'),
      width: '90px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatTime(row.startTime)}</span>
      ),
    },
    {
      key: 'status',
      header: t('meeting.columns.status'),
      width: '130px',
      render: (_value, row) => (
        <Badge variant={STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getMeetingStatusLabelKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'location',
      header: t('meeting.columns.location'),
      width: '150px',
      render: (_value, row) => {
        if (!row.location) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{row.location}</span>;
      },
    },
    {
      key: 'organizerName',
      header: t('meeting.columns.organizer'),
      width: '150px',
      render: (_value, row) => {
        if (!row.organizerName) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{row.organizerName}</span>;
      },
    },
  ];
}

// ─── Filter Configuration ───

/** Hook that builds filters: status (enum, static, default SCHEDULED) */
export function useMeetingFilters(): FilterConfig[] {
  const { t } = useTranslation();

  return [
    {
      key: 'status',
      label: t('meeting.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'SCHEDULED', label: t('meeting.status.SCHEDULED') },
        { value: 'IN_PROGRESS', label: t('meeting.status.IN_PROGRESS') },
        { value: 'COMPLETED', label: t('meeting.status.COMPLETED') },
        { value: 'CANCELLED', label: t('meeting.status.CANCELLED') },
      ],
      defaultValue: ['SCHEDULED'],
    },
  ];
}
