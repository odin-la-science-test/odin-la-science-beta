import { lazy } from 'react';

import { SYSTEM_NEUTRAL } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { useNotificationStream, useUnreadCount } from './hooks';

const NotificationsPage = lazy(() =>
  import('./page').then((m) => ({ default: m.NotificationsPage })),
);

// Recent-items content for the cluster bell flyout (AgDR-LOCAL-0031). Lazy so the
// definition stays light; the shell hosts it inside the generic SystemFeedFlyout.
const NotificationFlyout = lazy(() =>
  import('./components/notification-list').then((m) => ({ default: m.NotificationList })),
);

export const notificationsModule: ModuleDefinition = {
  id: 'notifications',
  moduleKey: 'notification',
  translationKey: 'notifications.title',
  descriptionKey: 'notifications.description',
  icon: 'bell',
  // SYSTEM surface (AgDR-0224): generic Lucide glyph, no bespoke brand svgIcon,
  // no product `category`, and a NEUTRAL theme accent (not Hugin-emerald) — it is
  // reached from the utility cluster, not a hub.
  accentColor: SYSTEM_NEUTRAL,
  // SYSTEM platform (not 'lab'): a system surface carries NO Munin/Hugin brand.
  // With 'lab', the router wrapped /notifications in PlatformProvider(hugin) and
  // the page picked up the Hugin-green accent — the "notifications still green"
  // defect. 'system' → getPlatformId(...) === null → neutral, no platform context.
  platform: 'system',
  kind: 'system',
  providesNotifications: true,

  route: {
    // SYSTEM surface — top-level utility route, NOT under the /lab platform
    // (AgDR-0224 / LOCAL-0031): no Hugin brand tint, no platform breadcrumb.
    path: 'notifications',
    element: NotificationsPage,
  },

  // No activityPanel: notifications are a SYSTEM received-feed reached from the
  // cross-mode utility cluster bell flyout (AgDR-LOCAL-0031), not the IDE-only
  // Activity Bar rail. The unread badge lives on the cluster bell, not a rail icon.

  notificationProvider: {
    useUnreadCount,
    useStream: useNotificationStream,
    Flyout: NotificationFlyout,
  },

  widgets: [
    {
      id: 'notifications',
      titleKey: 'dashboard.widgets.notifications',
      icon: 'bell',
      component: lazy(() =>
        import('./components/notifications-widget').then((m) => ({
          default: m.NotificationsWidget,
        })),
      ),
      defaultSize: { w: 3, h: 3 },
      minSize: { w: 2, h: 2 },
      maxSize: { w: 6, h: 6 },
      defaultVisible: true,
    },
  ],

  search: null,

  // FEED layout (AgDR-0207 §10 / AgDR-LOCAL-0030 §3): a SYSTEM aggregator stream,
  // not a record collection — reverse-chron single-column feed, not table/cards.
  collection: { views: ['feed'] }, // AgDR-LOCAL-0021
};
