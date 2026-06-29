import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { phyloTreeApi } from './api';

const PhylogenyPage = lazy(() => import('./page').then((m) => ({ default: m.PhylogenyPage })));

export const phylogenyModule: ModuleDefinition = {
  id: 'phylogeny',
  moduleKey: 'phylogeny',
  translationKey: 'phylogeny.title',
  descriptionKey: 'phylogeny.description',
  icon: 'git-branch-plus',
  svgIcon: 'phylogeny',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'sciences',

  route: {
    path: 'lab/phylogeny',
    element: PhylogenyPage,
    children: [
      {
        path: 'lab/phylogeny/:id',
        element: lazy(() =>
          import('./components/nodes-page').then((m) => ({ default: m.NodesPage })),
        ),
      },
    ],
  },

  search: {
    resultTypeKey: 'phylogeny.title',
    resultIcon: 'git-branch-plus',
    resultRoute: '/lab/phylogeny',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await phyloTreeApi.search(query);
      const results = response.data;
      return results.map((tree) => ({
        id: tree.id,
        title: tree.name,
        subtitle: tree.description?.slice(0, 80),
      }));
    },
  },

  collection: { views: ['table', 'cards'] }, // AgDR-LOCAL-0021
};
