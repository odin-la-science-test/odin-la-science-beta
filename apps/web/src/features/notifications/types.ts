// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS TYPES - Domain types for notifications module
// ═══════════════════════════════════════════════════════════════════════════

import type { TFunction } from 'i18next';

import type { NotificationType } from '@/api/generated/enums';

export type { NotificationType } from '@/api/generated/enums';

// The notification types we localize. Each maps to `notifications.types.<TYPE>`.
// NotificationDto.type is an open `string` in the contract (no backend enum) —
// unknown types fall through to their raw value rather than a never-check.
const LOCALIZED_NOTIFICATION_TYPES = new Set<NotificationType>([
  'QUICKSHARE_RECEIVED',
  'CONTACT_ADDED',
  'INTERNAL_MAIL_RECEIVED',
  'SYSTEM',
  'SUPPORT_REPLY',
  'SUPPORT_STATUS_CHANGED',
  'MODULE_ACCESS_GRANTED',
  'NEW_LOGIN',
  'ORGANIZATION_INVITED',
  'ORGANIZATION_ROLE_CHANGED',
  'ORGANIZATION_REMOVED',
  'MESSAGE_RECEIVED',
  'MENTION_RECEIVED',
  'VALIDATION_APPROVED',
  'VALIDATION_REJECTED',
  'OOS_ALERT_RAISED',
]);

export function notificationTypeLabel(type: NotificationType, t: TFunction): string {
  return LOCALIZED_NOTIFICATION_TYPES.has(type) ? t(`notifications.types.${type}`) : String(type);
}

/** The notification fields needed to localize its display text. */
interface LocalizableNotification {
  type: string;
  title: string;
  message: string | null;
  metadata?: string | null;
}

function parseMetadata(metadata?: string | null): Record<string, unknown> {
  if (!metadata) return {};
  try {
    const parsed: unknown = JSON.parse(metadata);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * Localized title/message for a notification, in the user's current language.
 *
 * Notifications are emitted by the backend with rendered strings (an English
 * fallback). For types we know, we re-render the title from `type` + `metadata`
 * params via i18n — so the same notification reads FR for a French user and EN
 * for an English one — mirroring `notificationTypeLabel`. Unknown / un-migrated
 * types keep their stored strings (migrating the remaining emitters to carry
 * `metadata` is the systemic follow-up).
 */
// Per-type title renderer: which metadata field the localized title interpolates.
// `notifications.entries.<TYPE>.title` is re-rendered with `{ <param>: <metadata[param]> }`.
const TITLE_RENDERERS: Record<string, { i18nKey: string; param: string }> = {
  INTERNAL_MAIL_RECEIVED: {
    i18nKey: 'notifications.entries.INTERNAL_MAIL_RECEIVED.title',
    param: 'sender',
  },
  MENTION_RECEIVED: { i18nKey: 'notifications.entries.MENTION_RECEIVED.title', param: 'sender' },
  VALIDATION_APPROVED: {
    i18nKey: 'notifications.entries.VALIDATION_APPROVED.title',
    param: 'validatedBy',
  },
  VALIDATION_REJECTED: {
    i18nKey: 'notifications.entries.VALIDATION_REJECTED.title',
    param: 'validatedBy',
  },
  OOS_ALERT_RAISED: { i18nKey: 'notifications.entries.OOS_ALERT_RAISED.title', param: 'parameter' },
};

export function resolveNotificationText(
  n: LocalizableNotification,
  t: TFunction,
): { title: string; message: string | null } {
  const renderer = TITLE_RENDERERS[n.type];
  if (!renderer) {
    return { title: n.title, message: n.message };
  }
  const raw = parseMetadata(n.metadata)[renderer.param];
  const value = typeof raw === 'string' ? raw : '';
  return {
    title: t(renderer.i18nKey, { [renderer.param]: value }),
    message: n.message,
  };
}

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  NotificationDto as Notification,
  NotificationUnreadCountDto as UnreadCount,
} from '@/api/generated/schemas';
