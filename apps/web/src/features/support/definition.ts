import { lazy } from 'react';

import i18n from '@/i18n';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { supportApi } from './api';
import { ticketStatusLabel } from './types';

const SupportPage = lazy(() => import('./page').then((m) => ({ default: m.SupportPage })));

export const supportModule: ModuleDefinition = {
  id: 'support',
  moduleKey: 'support',
  translationKey: 'support.title',
  descriptionKey: 'support.description',
  icon: 'life-buoy',
  svgIcon: 'support',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'communication',

  route: {
    path: 'lab/support',
    element: SupportPage,
  },

  adminView: lazy(() => import('./admin-page').then((m) => ({ default: m.AdminSupportPage }))),

  activityPanel: {
    titleKey: 'support.title',
    icon: 'life-buoy',
    component: lazy(() => import('./components/support-panel')),
    priority: 40,
  },

  search: {
    resultTypeKey: 'support.title',
    resultIcon: 'life-buoy',
    resultRoute: '/lab/support',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await supportApi.search(query);
      return response.data.map((ticket) => ({
        id: ticket.id,
        title: ticket.subject,
        subtitle: ticketStatusLabel(ticket.status, i18n.t),
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards', 'kanban'], kanban: { statusField: 'status' } },
};
