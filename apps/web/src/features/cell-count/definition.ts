import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { cellCountApi } from './api';

const CellCountPage = lazy(() => import('./page').then((m) => ({ default: m.CellCountPage })));

export const cellCountModule: ModuleDefinition = {
  id: 'cell-count',
  moduleKey: 'cell-count',
  translationKey: 'cellCount.title',
  descriptionKey: 'cellCount.description',
  icon: 'microscope',
  svgIcon: 'cell-count',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'labo',

  route: {
    path: 'lab/cell-count',
    element: CellCountPage,
  },

  search: {
    resultTypeKey: 'cellCount.title',
    resultIcon: 'microscope',
    resultRoute: '/lab/cell-count',
    search: async (query) => {
      const response = await cellCountApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.sampleId ?? `#${item.id}`,
        subtitle: new Date(item.date).toLocaleDateString(),
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'calendar'], calendar: { dateField: 'date' } },
};
