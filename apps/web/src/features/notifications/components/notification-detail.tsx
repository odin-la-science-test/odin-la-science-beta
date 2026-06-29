import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Check, ExternalLink, Trash2 } from 'lucide-react';

import { DetailPanelContent } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { cn } from '@/lib/utils';

import { useDeleteNotification, useMarkAsRead } from '../hooks';
import { notificationColor, notificationIcon } from '../notification-rendering';
import type { Notification } from '../types';
import { notificationTypeLabel } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATION DETAIL - View details of a notification
// Renders content for CollectionLayout's detail portal
// ═══════════════════════════════════════════════════════════════════════════

interface NotificationDetailProps {
  notification: Notification;
  onClose: () => void;
}

export function NotificationDetail({ notification, onClose }: Readonly<NotificationDetailProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const markAsRead = useMarkAsRead();
  const deleteNotification = useDeleteNotification();

  const Icon = notificationIcon(notification.type);
  const iconColor = notificationColor(notification.type);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleMarkRead = () => {
    if (!notification.read) {
      markAsRead.mutate(notification.id);
    }
  };

  const handleDelete = () => {
    deleteNotification.mutate(notification.id, {
      onSuccess: () => {
        toast({ title: t('notifications.deleted') });
        onClose();
      },
    });
  };

  const handleNavigate = () => {
    if (notification.actionUrl) {
      if (!notification.read) markAsRead.mutate(notification.id);
      void navigate(notification.actionUrl);
    }
  };

  return (
    <DetailPanelContent
      title={notification.title}
      subtitle={formatDate(notification.createdAt)}
      badge={
        <div className="flex items-center gap-1.5">
          <Icon className={cn('h-3.5 w-3.5', iconColor)} />
          {!notification.read && <div className="h-2 w-2 rounded-full bg-[var(--module-accent)]" />}
        </div>
      }
      actions={
        <div className="flex items-center gap-1.5">
          {notification.actionUrl && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleNavigate}
              className="h-7 gap-1.5 text-xs"
            >
              <ExternalLink className="h-3 w-3" />
              {t('notifications.open')}
            </Button>
          )}
          {!notification.read && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkRead}
              aria-label={t('notifications.markAsRead')}
              className="h-7 gap-1.5 text-xs"
            >
              <Check className="h-3 w-3" />
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleDelete()}
            disabled={deleteNotification.isPending}
            aria-label={t('common.delete')}
            className="h-7 gap-1.5 text-xs text-destructive hover:text-destructive"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Type */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {t('notifications.type')}
          </span>
          <span className="text-sm">{notificationTypeLabel(notification.type, t)}</span>
        </div>

        {/* Message */}
        {notification.message && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {t('notifications.message')}
            </span>
            <div
              className={cn(
                'rounded-lg border border-border/40 bg-card p-4',
                'text-sm leading-relaxed whitespace-pre-wrap',
              )}
            >
              {notification.message}
            </div>
          </div>
        )}
      </div>
    </DetailPanelContent>
  );
}
