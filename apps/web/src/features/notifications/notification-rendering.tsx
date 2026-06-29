import {
  AlertTriangle,
  AtSign,
  type Bell,
  Building2,
  CheckCircle2,
  Info,
  LogIn,
  Mail,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Share2,
  Unlock,
  UserMinus,
  UserPlus,
  XCircle,
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATION RENDERING — Centralized icon/color maps for notification types
//
// NB: NotificationDto.type is an open `string` in the backend contract (no enum),
// so the maps are keyed by string and looked up via the helpers below, which fall
// back gracefully on unknown types — drift-proof if the backend adds a type.
//
// Single source of truth — used by:
// - NotificationList (features/notifications/components/)
// - NotificationsWidget (components/common/widgets/)
// - NotificationsPanel in GlobalSidebar (components/common/)
// ═══════════════════════════════════════════════════════════════════════════

export const NOTIFICATION_TYPE_ICONS: Record<string, typeof Bell> = {
  INTERNAL_MAIL_RECEIVED: Mail,
  QUICKSHARE_RECEIVED: Share2,
  CONTACT_ADDED: UserPlus,
  SYSTEM: Info,
  SUPPORT_REPLY: MessageSquare,
  SUPPORT_STATUS_CHANGED: RefreshCw,
  MODULE_ACCESS_GRANTED: Unlock,
  NEW_LOGIN: LogIn,
  ORGANIZATION_INVITED: Building2,
  ORGANIZATION_ROLE_CHANGED: RefreshCw,
  ORGANIZATION_REMOVED: UserMinus,
  MESSAGE_RECEIVED: MessageCircle,
  MENTION_RECEIVED: AtSign,
  VALIDATION_APPROVED: CheckCircle2,
  VALIDATION_REJECTED: XCircle,
  OOS_ALERT_RAISED: AlertTriangle,
};

export const NOTIFICATION_TYPE_COLORS: Record<string, string> = {
  INTERNAL_MAIL_RECEIVED: 'text-blue-500',
  QUICKSHARE_RECEIVED: 'text-blue-500',
  CONTACT_ADDED: 'text-emerald-500',
  SYSTEM: 'text-amber-500',
  SUPPORT_REPLY: 'text-purple-500',
  SUPPORT_STATUS_CHANGED: 'text-orange-500',
  MODULE_ACCESS_GRANTED: 'text-teal-500',
  NEW_LOGIN: 'text-rose-500',
  ORGANIZATION_INVITED: 'text-emerald-500',
  ORGANIZATION_ROLE_CHANGED: 'text-blue-500',
  ORGANIZATION_REMOVED: 'text-red-500',
  MESSAGE_RECEIVED: 'text-sky-500',
  MENTION_RECEIVED: 'text-indigo-500',
  VALIDATION_APPROVED: 'text-emerald-500',
  VALIDATION_REJECTED: 'text-red-500',
  OOS_ALERT_RAISED: 'text-amber-500',
};

// Lookups with a graceful fallback for unknown types (backend type is open `string`).
export const notificationIcon = (type: string): typeof Bell =>
  NOTIFICATION_TYPE_ICONS[type] ?? Info;

export const notificationColor = (type: string): string =>
  NOTIFICATION_TYPE_COLORS[type] ?? 'text-muted-foreground';
