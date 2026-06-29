import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { suppliersApi } from './api';

const SuppliersPage = lazy(() => import('./page').then((m) => ({ default: m.SuppliersPage })));

export const suppliersModule: ModuleDefinition = {
  id: 'suppliers',
  moduleKey: 'supplier',
  translationKey: 'suppliers.title',
  descriptionKey: 'suppliers.description',
  icon: 'truck',
  svgIcon: 'supplier',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'organisation',

  route: {
    path: 'lab/suppliers',
    element: SuppliersPage,
  },

  search: {
    resultTypeKey: 'suppliers.title',
    resultIcon: 'truck',
    resultRoute: '/lab/suppliers',
    search: async (query) => {
      const response = await suppliersApi.search(query);
      return response.data.map((s) => ({
        id: s.id,
        title: s.name,
        subtitle: s.email ?? s.phone ?? undefined,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
  },
};
