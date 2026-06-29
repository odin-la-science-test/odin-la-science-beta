import { lazy } from 'react';

import i18n from '@/i18n';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { useUnreadCount } from './hooks';
import { useChatStream } from './hooks/use-chat-stream';
import { getConversationTypeKey } from './types';

const ChatPage = lazy(() => import('./page').then((m) => ({ default: m.ChatPage })));

export const chatModule: ModuleDefinition = {
  id: 'chat',
  moduleKey: 'messaging',
  translationKey: 'chat.title',
  descriptionKey: 'chat.description',
  icon: 'message-circle',
  svgIcon: 'messaging',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  providesNotifications: true,
  category: 'communication',
  guestAccess: 'none',

  route: {
    path: 'lab/chat',
    element: ChatPage,
  },

  activityPanel: {
    titleKey: 'chat.title',
    icon: 'message-circle',
    component: lazy(() => import('./components/chat-activity-panel')),
    priority: 20,
    useBadgeCount: () => {
      const { data } = useUnreadCount();
      return data?.count ?? 0;
    },
  },

  notificationProvider: {
    useUnreadCount,
    useStream: useChatStream,
  },

  search: {
    resultTypeKey: 'chat.searchResultType',
    resultIcon: 'message-circle',
    resultRoute: '/lab/chat',
    search: async (query: string) => {
      const { chatApi } = await import('./api');
      const { data } = await chatApi.getConversations();
      const q = query.toLowerCase();
      return data
        .filter(
          (c) =>
            c.name?.toLowerCase().includes(q) ??
            c.members.some((m) => m.fullName.toLowerCase().includes(q)),
        )
        .map((c) => ({
          id: c.id,
          title: c.name ?? c.members.map((m) => m.fullName).join(', '),
          subtitle: i18n.t(getConversationTypeKey(c.type)),
        }));
    },
  },

  tour: [
    { titleKey: 'chat.tour.welcome.title', descriptionKey: 'chat.tour.welcome.description' },
    {
      element: '[data-tour="conversation-list"]',
      titleKey: 'chat.tour.conversationList.title',
      descriptionKey: 'chat.tour.conversationList.description',
      side: 'right',
    },
    {
      element: '[data-tour="message-input"]',
      titleKey: 'chat.tour.messageInput.title',
      descriptionKey: 'chat.tour.messageInput.description',
      side: 'top',
    },
    {
      element: '[data-tour="conversation-settings"]',
      titleKey: 'chat.tour.settings.title',
      descriptionKey: 'chat.tour.settings.description',
      side: 'bottom',
    },
  ],
};
