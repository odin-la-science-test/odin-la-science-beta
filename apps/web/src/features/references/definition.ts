import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { referencesApi } from './api';

const ReferencesPage = lazy(() => import('./page').then((m) => ({ default: m.ReferencesPage })));

export const referencesModule: ModuleDefinition = {
  id: 'references',
  moduleKey: 'reference',
  translationKey: 'references.title',
  descriptionKey: 'references.description',
  icon: 'book-marked',
  svgIcon: 'reference',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'outils',

  route: {
    path: 'lab/references',
    element: ReferencesPage,
  },

  search: {
    resultTypeKey: 'references.title',
    resultIcon: 'book-marked',
    resultRoute: '/lab/references',
    search: async (query) => {
      const response = await referencesApi.search(query);
      return response.data.map((ref) => ({
        id: ref.id,
        title: ref.title,
        subtitle: ref.authors ?? ref.type ?? undefined,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
  },
};
