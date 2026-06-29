import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { microplateApi } from './api';

const MicroPlatePage = lazy(() => import('./page').then((m) => ({ default: m.MicroPlatePage })));

export const microplateModule: ModuleDefinition = {
  id: 'microplate',
  moduleKey: 'microplate',
  translationKey: 'microplate.title',
  descriptionKey: 'microplate.description',
  icon: 'grid-3x3',
  svgIcon: 'microplate',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'labo',

  route: {
    path: 'lab/microplate',
    element: MicroPlatePage,
    children: [
      {
        path: 'lab/microplate/:id',
        element: lazy(() =>
          import('./components/wells-page').then((m) => ({ default: m.WellsPage })),
        ),
      },
    ],
  },

  search: {
    resultTypeKey: 'microplate.title',
    resultIcon: 'grid-3x3',
    resultRoute: '/lab/microplate',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await microplateApi.search(query);
      const results = response.data;
      return results.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: p.description?.slice(0, 80),
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
};
