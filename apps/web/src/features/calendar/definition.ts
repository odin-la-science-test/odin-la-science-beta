import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

const CalendarPage = lazy(() => import('./page').then((m) => ({ default: m.CalendarPage })));

export const calendarModule: ModuleDefinition = {
  id: 'calendar',
  moduleKey: 'calendar',
  translationKey: 'calendar.title',
  descriptionKey: 'calendar.description',
  icon: 'calendar-days',
  svgIcon: 'calendar',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'organisation',
  guestAccess: 'none',

  route: {
    path: 'lab/calendar',
    element: CalendarPage,
  },

  // AgDR-LOCAL-0021: calendar is a collection module — events render through the
  // shared `calendar` view (default) + `table`, not a bespoke component.
  collection: {
    views: ['calendar', 'table', 'cards'],
    calendar: { dateField: 'startAt' },
  },

  search: {
    resultTypeKey: 'calendar.searchResultType',
    resultIcon: 'calendar-days',
    resultRoute: '/lab/calendar',
    search: async (query: string) => {
      const { calendarApi } = await import('./api');
      const { data } = await calendarApi.search(query);
      return data.map((e) => ({
        id: e.id,
        title: e.title,
        subtitle: e.startAt ? new Date(e.startAt).toLocaleDateString() : undefined,
      }));
    },
  },
};
