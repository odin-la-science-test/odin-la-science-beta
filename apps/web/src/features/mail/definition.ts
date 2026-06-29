import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { useMailUnreadCount } from './hooks';

const MailPage = lazy(() => import('./page').then((m) => ({ default: m.MailPage })));

export const mailModule: ModuleDefinition = {
  id: 'mail',
  moduleKey: 'mail',
  translationKey: 'mail.title',
  descriptionKey: 'mail.description',
  icon: 'mail',
  svgIcon: 'mail',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'outils',
  guestAccess: 'none',

  route: {
    path: 'lab/mail',
    element: MailPage,
  },

  // The backend emits an INTERNAL_MAIL_RECEIVED notification per recipient and
  // exposes GET /mail/unread-count. Surface both through the notification SPI so
  // the unread count reaches the shell, instead of being computed and discarded.
  notificationProvider: {
    useUnreadCount: () => {
      const { data, isLoading } = useMailUnreadCount();
      return { data: typeof data === 'number' ? { count: data } : undefined, isLoading };
    },
    // Internal mail has no realtime channel; the unread query self-refreshes via
    // its own refetchInterval, so the stream is a no-op.
    useStream: () => undefined,
  },

  search: null,
};
