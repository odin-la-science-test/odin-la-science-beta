import { lazy } from 'react';

import { ReservationDtoStatus } from '@/api/generated/schemas';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { reservationApi } from './api';

const ReservationPage = lazy(() => import('./page').then((m) => ({ default: m.ReservationPage })));

export const reservationModule: ModuleDefinition = {
  id: 'reservation',
  moduleKey: 'reservation',
  translationKey: 'reservation.title',
  descriptionKey: 'reservation.description',
  icon: 'calendar-check',
  svgIcon: 'reservation',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'organisation',

  route: {
    path: 'lab/reservation',
    element: ReservationPage,
  },

  collection: {
    views: ['table', 'calendar', 'timeline', 'kanban'],
    calendar: { dateField: 'startDate' },
    timeline: { startField: 'startDate', endField: 'endDate' },
    kanban: { statusField: 'status', statuses: Object.values(ReservationDtoStatus) },
  },

  search: {
    resultTypeKey: 'reservation.title',
    resultIcon: 'calendar-check',
    resultRoute: '/lab/reservation',
    search: async (query) => {
      const response = await reservationApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.equipmentName ?? `#${item.id}`,
        subtitle: item.purpose ?? undefined,
      }));
    },
  },
};
