import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';
import { registerSignetProvider } from '@/stores/signet-dialog-store';

import { signetsApi } from './api';
import { useAddItem, useCreateSignet, useMySignets } from './hooks';

// Register signet provider so shared components can access hooks via the store
registerSignetProvider({ useMySignets, useCreateSignet, useAddItem });

const SignetsPage = lazy(() => import('./page').then((m) => ({ default: m.SignetsPage })));

export const signetsModule: ModuleDefinition = {
  id: 'signets',
  moduleKey: 'signet',
  translationKey: 'signets.title',
  descriptionKey: 'signets.description',
  icon: 'library-big',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'cross-cutting',

  route: {
    path: 'lab/signets',
    element: SignetsPage,
    children: [
      // Parent→child drill-down: a signet's items as a first-class browsable
      // collection (#169, AgDR-0230 / AgDR-LOCAL-0034), like organization→members.
      {
        path: 'lab/signets/:id',
        element: lazy(() =>
          import('./components/signet-items-page').then((m) => ({ default: m.SignetItemsPage })),
        ),
      },
    ],
  },

  search: {
    resultTypeKey: 'signets.title',
    resultIcon: 'library-big',
    resultRoute: '/lab/signets',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await signetsApi.search(query);
      const results = response.data;
      return results.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: c.description ?? undefined,
      }));
    },
  },

  collection: { views: ['table', 'cards'] }, // AgDR-LOCAL-0021
};
