import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, StatItem } from '@/components/modules/types';
import { toDisplay } from '@/lib/to-display';
import { cn } from '@/lib/utils';

import { notificationColor, notificationIcon } from './notification-rendering';
import type { Notification } from './types';
import { notificationTypeLabel } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Table Columns ───

export function getNotificationColumns(
  _data: Notification[],
  t: TFunction,
): ColumnDef<Notification>[] {
  return [
    {
      key: 'type',
      header: t('notifications.type'),
      width: '120px',
      render: (_value, row) => {
        const type = row.type;
        const Icon = notificationIcon(type);
        const colorClass = notificationColor(type);
        return (
          <div className="flex items-center gap-1.5">
            <Icon className={cn('h-3.5 w-3.5', colorClass)} />
            <Badge variant="secondary" size="sm">
              {notificationTypeLabel(type, t)}
            </Badge>
          </div>
        );
      },
    },
    {
      key: 'title',
      header: t('notifications.titleLabel'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn('truncate font-medium', !row.read && 'text-foreground')}>
            {row.title}
          </span>
          {!row.read && <div className="h-2 w-2 shrink-0 rounded-full bg-[var(--module-accent)]" />}
        </div>
      ),
    },
    {
      key: 'message',
      header: t('notifications.message'),
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="block max-w-[300px] truncate text-sm text-muted-foreground">
            {toDisplay(value)}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      header: t('notifications.date'),
      sortable: true,
      width: '110px',
      render: (value) => (
        <span className="text-sm text-muted-foreground">
          {new Date(toDisplay(value)).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];
}

// ─── Stats Computation ───

export function computeNotificationStats(data: Notification[], t: TFunction): StatItem[] {
  const total = data.length;
  const unread = data.filter((n) => !n.read).length;

  return [
    { label: t('common.total'), value: total },
    { label: t('notifications.unread'), value: unread, color: unread > 0 ? 'warning' : 'default' },
  ];
}

// ─── Card Configuration ───

export function getNotificationCardConfig(t: TFunction): CardConfig<Notification> {
  return {
    titleField: 'title',
    badges: [
      {
        key: 'type',
        render: (_value, row) => {
          const type = row.type;
          const Icon = notificationIcon(type);
          const colorClass = notificationColor(type);
          return (
            <div className="flex items-center gap-1">
              <Icon className={cn('h-3 w-3', colorClass)} />
              <Badge variant="secondary" size="sm">
                {notificationTypeLabel(type, t)}
              </Badge>
            </div>
          );
        },
      },
      {
        key: 'read',
        render: (value) => {
          if (value) return null;
          return <div className="h-2 w-2 rounded-full bg-[var(--module-accent)]" />;
        },
      },
    ],
    descriptionField: 'message',
    descriptionLabel: t('notifications.message'),
    infoFields: [
      {
        key: 'createdAt',
        label: t('notifications.date'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">
            {new Date(toDisplay(value)).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'short',
            })}
          </span>
        ),
      },
    ],
  };
}
