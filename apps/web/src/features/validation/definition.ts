import { lazy } from 'react';

import i18n from '@/i18n';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { validationApi } from './api';
import { getValidationStatusLabelKey } from './types';

const ValidationPage = lazy(() => import('./page').then((m) => ({ default: m.ValidationPage })));

export const validationModule: ModuleDefinition = {
  id: 'validation',
  moduleKey: 'validation',
  translationKey: 'validation.title',
  descriptionKey: 'validation.description',
  icon: 'check-circle',
  svgIcon: 'validation',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'qualite',

  route: {
    path: 'lab/validation',
    element: ValidationPage,
  },

  search: {
    resultTypeKey: 'validation.title',
    resultIcon: 'check-circle',
    resultRoute: '/lab/validation',
    search: async (query) => {
      const response = await validationApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: `${item.sourceModule} #${item.entityId}`,
        subtitle: i18n.t(getValidationStatusLabelKey(item.status)),
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'kanban'], kanban: { statusField: 'status' } },
};
