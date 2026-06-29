import { createCollectionPage } from '@/lib/create-collection-page';

import { NotificationDetail } from './components';
import {
  computeNotificationStats,
  getNotificationCardConfig,
  getNotificationColumns,
} from './config';
import { useMyNotifications } from './hooks';
import type { Notification } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS PAGE - Full page for notification history
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const NotificationsPage = createCollectionPage<Notification>({
  moduleKey: 'notification',
  iconName: 'bell',
  // SYSTEM surface reached from the utility cluster, not the Hugin Lab hub
  // (AgDR-LOCAL-0030 §3): back-navigates to the neutral system home, not /lab.
  backTo: '/home',
  search: false,
  translations: (t) => ({
    title: t('notifications.title'),
    searchPlaceholder: '',
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('notifications.emptyTitle'),
    emptyDatabase: t('notifications.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyNotifications,
  defaultSort: { key: 'createdAt', direction: 'desc' },
  columns: getNotificationColumns,
  computeStats: computeNotificationStats,
  cardConfig: getNotificationCardConfig,
  renderDetail: ({ item, onClose }) => <NotificationDetail notification={item} onClose={onClose} />,
  showCompare: false,
  showExport: false,
  // FEED layout: a SYSTEM aggregator stream, not a record collection. Single
  // source of truth with definition.ts (AgDR-0207 §10 / AgDR-LOCAL-0030 §3 /
  // AgDR-LOCAL-0021). Was ['table','cards'], which overrode the declared feed
  // catalogue and contradicted the module's kind:'system'.
  collection: { views: ['feed'] },
  // AgDR-LOCAL-0021 §5: notifications are a transient feed — records are
  // ephemeral (marked-read / deleted / purged) and have NO stable per-id detail
  // route (definition has `search: null`, no `resultRoute`; the detail is an
  // inline slide-over via renderDetail, and the only outward link is the event's
  // actionUrl, not a `/notifications/:id` page). Favouriting would dangle, so
  // favorite is OFF. annotations + signets keep their default `moduleKey`.
  entityActions: { favorite: false },
});
