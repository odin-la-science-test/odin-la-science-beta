import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { meetingApi } from './api';

const MeetingPage = lazy(() => import('./page').then((m) => ({ default: m.MeetingPage })));

export const meetingModule: ModuleDefinition = {
  id: 'meeting',
  moduleKey: 'meeting',
  translationKey: 'meeting.title',
  descriptionKey: 'meeting.description',
  icon: 'users',
  svgIcon: 'meeting',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'organisation',

  route: {
    path: 'lab/meeting',
    element: MeetingPage,
  },

  search: {
    resultTypeKey: 'meeting.title',
    resultIcon: 'users',
    resultRoute: '/lab/meeting',
    search: async (query) => {
      const response = await meetingApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: item.location ?? item.organizerName ?? undefined,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban', 'calendar'],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'date' },
  },
};
