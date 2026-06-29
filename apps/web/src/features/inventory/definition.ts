import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { inventoryApi } from './api';

const InventoryPage = lazy(() => import('./page').then((m) => ({ default: m.InventoryPage })));

export const inventoryModule: ModuleDefinition = {
  id: 'inventory',
  moduleKey: 'inventory',
  entitySlug: 'inventory-item', // entity slug ≠ module key (LOCAL-0008 morph map / AgDR-0231)
  translationKey: 'inventory.title',
  descriptionKey: 'inventory.description',
  icon: 'package',
  svgIcon: 'inventory',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'labo',

  route: {
    path: 'lab/inventory',
    element: InventoryPage,
  },

  search: {
    resultTypeKey: 'inventory.title',
    resultIcon: 'package',
    resultRoute: '/lab/inventory',
    search: async (query) => {
      const response = await inventoryApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.name,
        subtitle: item.supplier ?? item.type,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'calendar'],
    calendar: { dateField: 'expirationDate' },
  },
};
