import { lazy } from 'react';

import { EquipmentDtoStatus } from '@/api/generated/schemas';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { equipmentApi } from './api';

const EquipmentPage = lazy(() => import('./page').then((m) => ({ default: m.EquipmentPage })));

export const equipmentModule: ModuleDefinition = {
  id: 'equipment',
  moduleKey: 'equipment',
  translationKey: 'equipment.title',
  descriptionKey: 'equipment.description',
  icon: 'wrench',
  svgIcon: 'equipment',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'labo',

  route: {
    path: 'lab/equipment',
    element: EquipmentPage,
  },

  search: {
    resultTypeKey: 'equipment.title',
    resultIcon: 'wrench',
    resultRoute: '/lab/equipment',
    search: async (query) => {
      const response = await equipmentApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.name,
        subtitle: item.brand ?? item.type ?? undefined,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban', 'calendar'],
    kanban: {
      statusField: 'status',
      statuses: Object.values(EquipmentDtoStatus),
    },
    calendar: { dateField: 'nextMaintenanceDate' },
  },
};
