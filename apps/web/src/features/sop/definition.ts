import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { sopApi } from './api';

const SopPage = lazy(() => import('./page').then((m) => ({ default: m.SopPage })));

export const sopModule: ModuleDefinition = {
  id: 'sop',
  moduleKey: 'sop',
  entitySlug: 'sop-procedure', // entity slug ≠ module key (LOCAL-0008 morph map / AgDR-0231)
  translationKey: 'sop.title',
  descriptionKey: 'sop.description',
  icon: 'file-check',
  svgIcon: 'sop',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'qualite',

  route: {
    path: 'lab/sop',
    element: SopPage,
  },

  search: {
    resultTypeKey: 'sop.title',
    resultIcon: 'file-check',
    resultRoute: '/lab/sop',
    search: async (query) => {
      const response = await sopApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: item.category ?? `v${item.version}`,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban'],
    kanban: { statusField: 'status' },
  },
};
