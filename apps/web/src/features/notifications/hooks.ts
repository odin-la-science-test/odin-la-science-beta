import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { presenceControllerGetConnected } from '@/api/generated/presence/presence';
import { type ActivityLogConfig, logActivity } from '@/hooks/create-crud-hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import { useAuthStore } from '@/stores/auth-store';
import { useOnlineUsersStore } from '@/stores/online-users-store';

import { notificationsApi } from './api';
import { type Notification, resolveNotificationText } from './types';

const ssePresenceSchema = z.array(z.number());
const sseNotificationSchema = z.looseObject({ type: z.string() });

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS HOOKS - TanStack Query + real-time SSE
// ═══════════════════════════════════════════════════════════════════════════

export const notificationsKeys = {
  all: ['notifications'] as const,
  list: () => [...notificationsKeys.all, 'list'] as const,
  unreadCount: () => [...notificationsKeys.all, 'unread-count'] as const,
};

/**
 * My notifications — disabled for guests (403 guaranteed). Title/message are
 * localized into the user's current language here (see `resolveNotificationText`),
 * so every consumer (bell, list, panel, widget, page) renders bilingual text
 * with no per-component i18n wiring.
 */
export const useMyNotifications = () => {
  const { t } = useTranslation();
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');
  const localize = useCallback(
    (data: Notification[]): Notification[] =>
      data.map((n) => ({ ...n, ...resolveNotificationText(n, t) })),
    [t],
  );
  return useQuery({
    queryKey: notificationsKeys.list(),
    queryFn: () => notificationsApi.getMyNotifications().then((res) => res.data.data),
    enabled: !isGuest,
    select: localize,
  });
};

/** Unread counter — disabled for guests (403 guaranteed) */
export const useUnreadCount = () => {
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');
  return useQuery({
    queryKey: notificationsKeys.unreadCount(),
    queryFn: () => notificationsApi.getUnreadCount().then((res) => res.data),
    enabled: !isGuest,
  });
};

// ─── Mapping notification type → query keys to invalidate ───

const CROSS_MODULE_INVALIDATIONS: Record<string, readonly string[][]> = {
  MODULE_ACCESS_GRANTED: [['modules']],
  SUPPORT_STATUS_CHANGED: [['support']],
  SUPPORT_REPLY: [['support']],
};

/**
 * Real-time SSE connection to receive notifications instantly.
 * Automatically invalidates the TanStack Query cache (notifications + affected modules).
 * Mount only once in AppShell.
 */
export const useNotificationStream = () => {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isAuthenticated || isGuest) return;

    const ctrl = new AbortController();
    controllerRef.current = ctrl;

    // Initial presence load (before SSE events arrive)
    presenceControllerGetConnected(undefined, ctrl.signal)
      .then((res) => useOnlineUsersStore.getState().setOnlineUsers(res.data.map((p) => p.userId)))
      .catch(() => {
        /* silent fallback — the SSE events will take over */
      });

    void fetchEventSource('/api/v1/notifications/stream', {
      method: 'GET',
      credentials: 'include',
      signal: ctrl.signal,
      openWhenHidden: true,

      onmessage(event) {
        // Update presence via SSE
        if (event.event === 'presence') {
          try {
            const ids = ssePresenceSchema.parse(JSON.parse(event.data));
            useOnlineUsersStore.getState().setOnlineUsers(ids);
          } catch {
            // Not critical — we wait for the next event
          }
          return;
        }

        if (event.event && event.event !== 'notification') return;

        // Invalidate the notifications cache
        void queryClient.invalidateQueries({ queryKey: notificationsKeys.list() });
        void queryClient.invalidateQueries({ queryKey: notificationsKeys.unreadCount() });

        // Invalidate the cross-module cache if applicable
        try {
          const parsed = sseNotificationSchema.parse(JSON.parse(event.data));
          const keys = CROSS_MODULE_INVALIDATIONS[parsed.type];
          if (keys) {
            keys.forEach((key) => void queryClient.invalidateQueries({ queryKey: key }));
          }
        } catch {
          // Not critical — the notification is already invalidated
        }
      },

      onerror() {
        // 5s delay before reconnection to avoid saturating the pool
        return 5000;
      },
    });

    return () => ctrl.abort();
  }, [isAuthenticated, isGuest, queryClient]);
};

const AL: ActivityLogConfig = {
  translationPrefix: 'activity.notifications',
  accentColor: HUGIN_PRIMARY,
};

/** Mark a notification as read */
export const useMarkAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const result = await notificationsApi.markAsRead(id).then((res) => res.data);
      logActivity(AL, 'markAsRead', 'check');
      return result;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: notificationsKeys.list() }),
        queryClient.invalidateQueries({ queryKey: notificationsKeys.unreadCount() }),
      ]),
  });
};

/** Mark all notifications as read */
export const useMarkAllAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const result = await notificationsApi.markAllAsRead();
      logActivity(AL, 'markAllAsRead', 'check-check');
      return result;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: notificationsKeys.list() }),
        queryClient.invalidateQueries({ queryKey: notificationsKeys.unreadCount() }),
      ]),
  });
};

/** Delete a notification */
export const useDeleteNotification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const result = await notificationsApi.delete(id);
      logActivity(AL, 'delete', 'trash-2');
      return result;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: notificationsKeys.list() }),
        queryClient.invalidateQueries({ queryKey: notificationsKeys.unreadCount() }),
      ]),
  });
};
