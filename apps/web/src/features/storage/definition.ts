import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { storageApi } from './api';

const StoragePage = lazy(() => import('./page').then((m) => ({ default: m.StoragePage })));

export const storageModule: ModuleDefinition = {
  id: 'storage',
  moduleKey: 'storage-location',
  translationKey: 'storage.title',
  descriptionKey: 'storage.description',
  icon: 'map-pin',
  svgIcon: 'storage-location',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'labo',

  route: {
    path: 'lab/storage',
    element: StoragePage,
  },

  search: {
    resultTypeKey: 'storage.title',
    resultIcon: 'map-pin',
    resultRoute: '/lab/storage',
    search: async (query) => {
      const response = await storageApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.name,
        subtitle: item.fullPath ?? item.type,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
  },
};
