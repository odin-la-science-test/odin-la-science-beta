import {
  notificationControllerDelete,
  notificationControllerFindAll,
  notificationControllerMarkAllAsRead,
  notificationControllerMarkAsRead,
  notificationControllerUnreadCount,
} from '@/api/generated/notifications/notifications';
import type { PagedNotificationsDto } from '@/api/generated/schemas';
import type { ApiResult } from '@/api/module-api-factory';

import type { Notification, UnreadCount } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS API — backed by the orval-generated client (AgDR-0080)
//
// findAll returns a paginated envelope (PagedNotificationsDto, now modelled —
// it was untyped before → orval `void`). markAsRead is PUT (the old axios call
// used PATCH → 405). `markAllAsRead` (PATCH /read-all) was a phantom route wired
// to the FE; the backend route + service are now implemented. The SSE stream
// stays on a native EventSource (not an orval JSON fn).
// ═══════════════════════════════════════════════════════════════════════════

export const notificationsApi = {
  getMyNotifications: (): Promise<ApiResult<PagedNotificationsDto>> =>
    notificationControllerFindAll().then((data) => ({ data })),

  getUnreadCount: (): Promise<ApiResult<UnreadCount>> =>
    notificationControllerUnreadCount().then((data) => ({ data })),

  markAsRead: (id: number): Promise<ApiResult<Notification>> =>
    notificationControllerMarkAsRead(id).then((data) => ({ data })),

  markAllAsRead: () => notificationControllerMarkAllAsRead(),

  delete: (id: number) => notificationControllerDelete(id),
};
