import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { oosAlertApi } from './api';

const OosAlertPage = lazy(() => import('./page').then((m) => ({ default: m.OosAlertPage })));

export const oosAlertModule: ModuleDefinition = {
  id: 'oos-alert',
  moduleKey: 'oos-alert',
  translationKey: 'oosAlert.title',
  descriptionKey: 'oosAlert.description',
  icon: 'alert-triangle',
  svgIcon: 'oos-alert',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'qualite',

  route: {
    path: 'lab/oos-alerts',
    element: OosAlertPage,
  },

  search: {
    resultTypeKey: 'oosAlert.title',
    resultIcon: 'alert-triangle',
    resultRoute: '/lab/oos-alerts',
    search: async (query) => {
      const response = await oosAlertApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.parameter,
        subtitle: item.sourceModule,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban', 'calendar'],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'detectedAt' },
  },
};
