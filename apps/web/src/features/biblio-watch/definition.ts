import { lazy } from 'react';

import { biblioWatchControllerSearch } from '@/api/generated/biblio-watch/biblio-watch';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

const BiblioWatchPage = lazy(() => import('./page').then((m) => ({ default: m.BiblioWatchPage })));

export const biblioWatchModule: ModuleDefinition = {
  id: 'biblio-watch',
  moduleKey: 'biblio-watch',
  translationKey: 'biblioWatch.title',
  descriptionKey: 'biblioWatch.description',
  icon: 'book-open',
  svgIcon: 'biblio-watch',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'outils',

  route: {
    path: 'lab/biblio-watch',
    element: BiblioWatchPage,
  },

  search: {
    resultTypeKey: 'biblioWatch.title',
    resultIcon: 'book-open',
    resultRoute: '/lab/biblio-watch',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const page = await biblioWatchControllerSearch({ query });
      return page.data.map((a) => ({
        id: a.id,
        title: a.name,
        subtitle: a.keywords.slice(0, 3).join(', '),
      }));
    },
  },
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
};
