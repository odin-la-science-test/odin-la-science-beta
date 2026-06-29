import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Bell, CheckCheck } from 'lucide-react';

import { DashboardWidgetWrapper } from '@/components/common/widgets/widget-wrapper';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { formatRelativeTime } from '@/lib/format-time';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';

import { useMarkAllAsRead, useMyNotifications, useUnreadCount } from '../hooks';
import { notificationIcon } from '../notification-rendering';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS WIDGET - Shows recent unread notifications
//
// Container-query responsive:
//   < @xs  → compact: icon + title only
//   >= @xs → full: icon + title + message + timestamp
// ═══════════════════════════════════════════════════════════════════════════

export function NotificationsWidget() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: notifications, isLoading } = useMyNotifications();
  const { data: unreadData } = useUnreadCount();
  const markAllAsRead = useMarkAllAsRead();

  const unreadCount = unreadData?.count ?? 0;
  const recentNotifications = (notifications ?? []).slice(0, 4);
  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  const notificationsContent =
    recentNotifications.length === 0 ? (
      <div className="flex h-full flex-col items-center justify-center text-muted-foreground/60">
        <Bell className="mb-2 h-6 w-6 opacity-40" />
        <p className="text-xs">{t('dashboard.noNotifications')}</p>
      </div>
    ) : (
      <div className="grid h-full auto-rows-fr gap-0.5">
        {recentNotifications.map((notif) => (
          <button
            key={notif.id}
            onClick={() => {
              if (notif.actionUrl) void navigate(notif.actionUrl);
              else void navigate(registry.getRoutePath('notifications') ?? '/notifications');
            }}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-2 text-left @xs:gap-2.5 @xs:px-2.5',
              'group transition-all duration-150 hover:bg-muted/30',
              !notif.read && 'bg-primary/5',
            )}
          >
            <span
              className={cn(
                'shrink-0 transition-opacity',
                notif.read ? 'opacity-40' : 'opacity-80',
              )}
            >
              {(() => {
                const Icon = notificationIcon(notif.type);
                return <Icon className="h-3.5 w-3.5" />;
              })()}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  'truncate text-xs',
                  notif.read ? 'text-muted-foreground' : 'font-medium text-foreground',
                )}
              >
                {notif.title}
              </p>
              {notif.message && (
                <p className="mt-0.5 line-clamp-1 hidden text-[10px] text-muted-foreground/60 @xs:block">
                  {notif.message}
                </p>
              )}
            </div>
            <span className="hidden shrink-0 text-[9px] text-muted-foreground/40 @xs:inline">
              {formatRelativeTime(notif.createdAt, t)}
            </span>
          </button>
        ))}
      </div>
    );

  return (
    <DashboardWidgetWrapper>
      <div className="flex h-full flex-col gap-2">
        <div className="flex shrink-0 items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Bell className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden @3xs:inline">{t('dashboard.widgets.notifications')}</span>
            <span
              className="ml-0.5 rounded-full bg-destructive/15 px-1.5 py-0.5 text-[9px] font-semibold text-destructive"
              aria-live="polite"
              aria-atomic="true"
            >
              {unreadCount > 0 ? badgeLabel : ''}
            </span>
          </h3>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => markAllAsRead.mutate()}
                    className="mr-1 flex items-center gap-0.5 text-[10px] text-muted-foreground/60 transition-colors hover:text-foreground"
                  >
                    <CheckCheck className="h-3 w-3" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('dashboard.markAllRead')}</TooltipContent>
              </Tooltip>
            )}
            <button
              onClick={() =>
                void navigate(registry.getRoutePath('notifications') ?? '/notifications')
              }
              className="hidden items-center gap-0.5 text-[10px] text-muted-foreground/60 transition-colors hover:text-foreground @xs:flex"
            >
              {t('dashboard.viewAll')}
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 scrollbar-thin overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 animate-pulse rounded-lg bg-muted/20 @xs:h-10" />
              ))}
            </div>
          ) : (
            notificationsContent
          )}
        </div>
      </div>
    </DashboardWidgetWrapper>
  );
}
