import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { organizationApi } from './api';

const OrganizationPage = lazy(() =>
  import('./page').then((m) => ({ default: m.OrganizationPage })),
);

export const organizationModule: ModuleDefinition = {
  id: 'organization',
  moduleKey: 'organization',
  translationKey: 'organization.title',
  descriptionKey: 'organization.description',
  icon: 'building-2',
  svgIcon: 'organization',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'organisation',

  route: {
    path: 'lab/organization',
    element: OrganizationPage,
    children: [
      {
        path: 'lab/organization/:id',
        element: lazy(() =>
          import('./components/members-page').then((m) => ({ default: m.MembersPage })),
        ),
      },
    ],
  },

  adminView: lazy(() => import('./admin-page').then((m) => ({ default: m.AdminOrganizationPage }))),

  search: {
    resultTypeKey: 'organization.title',
    resultIcon: 'building-2',
    resultRoute: '/lab/organization',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await organizationApi.search(query);
      const results = response.data;
      return results.map((o) => ({
        id: o.id,
        title: o.name,
        subtitle: o.createdByName,
      }));
    },
  },

  collection: { views: ['table', 'cards'] }, // AgDR-LOCAL-0021
};
