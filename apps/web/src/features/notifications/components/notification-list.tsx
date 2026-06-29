import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Bell, Check, CheckCheck, ExternalLink, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

// Direct leaf import (not the shared barrel): the bell flyout lazy-loads this
// list from the notifications definition, and the barrel would close a cycle
// definition -> list -> shared barrel -> hooks -> registry -> definition.
import { EmptyState } from '@/components/modules/shared/empty-state';
import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { formatRelativeTime } from '@/lib/format-time';
import { cn } from '@/lib/utils';

import {
  useDeleteNotification,
  useMarkAllAsRead,
  useMarkAsRead,
  useMyNotifications,
} from '../hooks';
import { notificationColor, notificationIcon } from '../notification-rendering';
import type { Notification } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATION LIST - Main list component for notifications page
// ═══════════════════════════════════════════════════════════════════════════

interface NotificationItemProps {
  notification: Notification;
  onMarkRead: (id: number) => void;
  onDelete: (id: number) => void;
  onNavigate: (url: string) => void;
}

function NotificationItem({
  notification,
  onMarkRead,
  onDelete,
  onNavigate,
}: Readonly<NotificationItemProps>) {
  const { t } = useTranslation();
  const [showActions, setShowActions] = useState(false);
  const Icon = notificationIcon(notification.type);
  const iconColor = notificationColor(notification.type);

  const handleActivate = () => {
    if (!notification.read) onMarkRead(notification.id);
    if (notification.actionUrl) onNavigate(notification.actionUrl);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      role="button"
      tabIndex={0}
      aria-label={notification.title}
      className={cn(
        'group flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
        notification.read
          ? 'border-border/30 bg-card hover:bg-muted/30'
          : 'border-border/60 bg-card shadow-sm hover:bg-muted/40',
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      onFocus={() => setShowActions(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setShowActions(false);
      }}
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate();
        }
      }}
    >
      {/* Icon */}
      <div className={cn('mt-0.5 rounded-lg bg-muted/50 p-2', !notification.read && 'bg-muted')}>
        <Icon className={cn('h-4 w-4', iconColor)} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p
            className={cn(
              'truncate text-sm',
              notification.read ? 'text-muted-foreground' : 'font-medium text-foreground',
            )}
          >
            {notification.title}
          </p>
          {!notification.read && <span className="h-2 w-2 flex-shrink-0 rounded-full bg-primary" />}
        </div>
        {notification.message && (
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
            {notification.message}
          </p>
        )}
        <p className="mt-1 text-[11px] text-muted-foreground/60">
          {formatRelativeTime(notification.createdAt, t)}
        </p>
      </div>

      {/* Actions */}
      <AnimatePresence>
        {showActions && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex flex-shrink-0 items-center gap-1"
          >
            {notification.actionUrl && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(notification.actionUrl!);
                    }}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('notifications.open')}</TooltipContent>
              </Tooltip>
            )}
            {!notification.read && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkRead(notification.id);
                    }}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('notifications.markAsRead')}</TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(notification.id);
                  }}
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">{t('notifications.delete')}</TooltipContent>
            </Tooltip>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function NotificationList() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: notifications = [] } = useMyNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();
  const deleteNotification = useDeleteNotification();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAsRead = (id: number) => {
    markAsRead.mutate(id);
  };

  const handleMarkAllAsRead = () => {
    markAllAsRead.mutate();
  };

  const handleDelete = (id: number) => {
    deleteNotification.mutate(id);
  };

  return (
    <div className="space-y-4">
      {/* Header actions */}
      {notifications.length > 0 && unreadCount > 0 && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllAsRead}
            disabled={markAllAsRead.isPending}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            <CheckCheck className="mr-1.5 h-3.5 w-3.5" />
            {t('notifications.markAllRead')}
          </Button>
        </div>
      )}

      {/* List */}
      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={t('notifications.emptyTitle')}
          description={t('notifications.emptyDesc')}
        />
      ) : (
        <div className="space-y-1.5">
          <AnimatePresence mode="sync">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkRead={handleMarkAsRead}
                onDelete={handleDelete}
                onNavigate={(url) => void navigate(url)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
