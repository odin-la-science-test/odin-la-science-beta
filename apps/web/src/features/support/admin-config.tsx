// ═══════════════════════════════════════════════════════════════════════════
// ADMIN SUPPORT CONFIG - Module configuration for createModulePage
// ═══════════════════════════════════════════════════════════════════════════
import type { TFunction } from 'i18next';
import { Clock } from 'lucide-react';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import { getPriorityVariant, getStatusVariant } from './config';
import type { SupportTicket } from './types';
import { ticketCategoryLabel, ticketPriorityLabel, ticketStatusLabel } from './types';

// ─── Table Columns ───

export function getAdminTicketColumns(
  _data: SupportTicket[],
  t: TFunction,
): ColumnDef<SupportTicket>[] {
  return [
    {
      key: 'id',
      header: '#',
      sortable: true,
      width: '60px',
      render: (_value, row) => <span className="text-muted-foreground">#{row.id}</span>,
    },
    {
      key: 'subject',
      header: t('adminSupport.subject'),
      sortable: true,
      render: (_value, row) => (
        <span className="block max-w-[200px] truncate font-medium">{row.subject}</span>
      ),
    },
    {
      key: 'ownerName',
      header: t('adminSupport.user'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex flex-col">
          <span className="truncate text-sm">{row.ownerName}</span>
          <span className="truncate text-xs text-muted-foreground">{row.ownerEmail}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('adminSupport.status'),
      sortable: true,
      width: '120px',
      render: (_value, row) => {
        const status = row.status;
        return (
          <Badge variant={getStatusVariant(status)} size="sm">
            {ticketStatusLabel(status, t)}
          </Badge>
        );
      },
    },
    {
      key: 'priority',
      header: t('adminSupport.priority'),
      sortable: true,
      width: '100px',
      render: (_value, row) => {
        const priority = row.priority;
        return (
          <Badge variant={getPriorityVariant(priority)} size="sm">
            {ticketPriorityLabel(priority, t)}
          </Badge>
        );
      },
    },
    {
      key: 'createdAt',
      header: t('adminSupport.date'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
  ];
}

// ─── Filter Configuration ───

export function getAdminTicketFilters(t: TFunction): FilterConfig[] {
  return [
    {
      key: 'status',
      label: t('adminSupport.status'),
      type: 'select',
      options: [
        { value: 'OPEN', label: t('adminSupport.stats.open') },
        { value: 'IN_PROGRESS', label: t('adminSupport.stats.inProgress') },
        { value: 'RESOLVED', label: t('adminSupport.stats.resolved') },
        { value: 'CLOSED', label: t('adminSupport.stats.closed') },
        { value: 'REOPENED', label: t('support.statuses.REOPENED') },
      ],
    },
    {
      key: 'priority',
      label: t('adminSupport.priority'),
      type: 'select',
      options: [
        { value: 'LOW', label: t('support.priorities.LOW') },
        { value: 'MEDIUM', label: t('support.priorities.MEDIUM') },
        { value: 'HIGH', label: t('support.priorities.HIGH') },
        { value: 'CRITICAL', label: t('support.priorities.CRITICAL') },
      ],
    },
  ];
}

// ─── Stats Computation ───

export function computeAdminTicketStats(data: SupportTicket[], t: TFunction): StatItem[] {
  const total = data.length;
  const open = data.filter((t) => t.status === 'OPEN').length;
  const inProgress = data.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolved = data.filter((t) => t.status === 'RESOLVED').length;
  const closed = data.filter((t) => t.status === 'CLOSED').length;

  return [
    { label: t('adminSupport.stats.total'), value: total },
    { label: t('adminSupport.stats.open'), value: open, color: 'default' },
    {
      label: t('adminSupport.stats.inProgress'),
      value: inProgress,
      color: inProgress > 0 ? 'warning' : 'default',
    },
    {
      label: t('adminSupport.stats.resolved'),
      value: resolved,
      color: resolved > 0 ? 'success' : 'default',
    },
    { label: t('adminSupport.stats.closed'), value: closed },
  ];
}

// ─── Export Columns ───

export function getAdminTicketExportColumns(
  _data: SupportTicket[],
  t: TFunction,
): { key: keyof SupportTicket; header: string }[] {
  return [
    { key: 'id', header: '#' },
    { key: 'subject', header: t('adminSupport.subject') },
    { key: 'ownerName', header: t('adminSupport.user') },
    { key: 'ownerEmail', header: t('support.email') },
    { key: 'status', header: t('adminSupport.status') },
    { key: 'priority', header: t('adminSupport.priority') },
    { key: 'category', header: t('support.category') },
    { key: 'createdAt', header: t('adminSupport.date') },
    { key: 'updatedAt', header: t('support.updatedAt') },
  ];
}

// ─── Card Configuration ───

export function getAdminTicketCardConfig(t: TFunction): CardConfig<SupportTicket> {
  return {
    titleField: 'subject',
    subtitleField: 'ownerName',
    badges: [
      {
        key: 'status',
        label: t('adminSupport.status'),
        render: (_value, row) => {
          const status = row.status;
          if (!status) return null;
          return (
            <Badge variant={getStatusVariant(status)} size="sm">
              {ticketStatusLabel(status, t)}
            </Badge>
          );
        },
      },
      {
        key: 'priority',
        label: t('adminSupport.priority'),
        render: (_value, row) => {
          const priority = row.priority;
          if (!priority) return null;
          return (
            <Badge variant={getPriorityVariant(priority)} size="sm">
              {ticketPriorityLabel(priority, t)}
            </Badge>
          );
        },
      },
    ],
    descriptionField: 'description',
    descriptionLabel: t('support.description'),
    infoFields: [
      {
        key: 'ownerEmail',
        label: t('support.email'),
        render: (_value, row) => (
          <span className="truncate text-xs text-muted-foreground">{row.ownerEmail}</span>
        ),
      },
      {
        key: 'category',
        label: t('support.category'),
        render: (_value, row) => (
          <Badge variant="secondary" size="sm">
            {ticketCategoryLabel(row.category, t)}
          </Badge>
        ),
      },
      {
        key: 'createdAt',
        label: t('adminSupport.date'),
        render: (_value, row) => (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {new Date(row.createdAt).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'short',
            })}
          </div>
        ),
      },
    ],
  };
}
