import { lazy } from 'react';

import { MUNIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { virologyApi } from './api';

const VirologyPage = lazy(() => import('./page').then((m) => ({ default: m.VirologyPage })));

export const virologyModule: ModuleDefinition = {
  id: 'virology',
  moduleKey: 'virology',
  entitySlug: 'viral-strain', // entity slug ≠ module key (LOCAL-0008 morph map / AgDR-0231)
  translationKey: 'virology.title',
  descriptionKey: 'virology.description',
  icon: 'bug',
  svgIcon: 'virology',
  accentColor: MUNIN_PRIMARY,
  platform: 'atlas',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'sciences',
  guestAccess: 'read',

  route: {
    path: 'atlas/virology',
    element: VirologyPage,
  },

  search: {
    resultTypeKey: 'virology.title',
    resultIcon: 'bug',
    resultRoute: '/atlas/virology',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await virologyApi.search(query);
      return response.data.map((s) => ({
        id: s.id,
        title: s.scientificName,
        subtitle: s.strainName ?? undefined,
        tags: s.hostRange?.slice(0, 3),
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
};
