import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { archiveApi } from './api';

const ArchivePage = lazy(() => import('./page').then((m) => ({ default: m.ArchivePage })));

export const archiveModule: ModuleDefinition = {
  id: 'archive',
  moduleKey: 'archive',
  translationKey: 'archive.title',
  descriptionKey: 'archive.description',
  icon: 'archive',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'cross-cutting',

  route: {
    path: 'lab/archive',
    element: ArchivePage,
  },

  search: {
    resultTypeKey: 'archive.title',
    resultIcon: 'archive',
    resultRoute: '/lab/archive',
    search: async (query) => {
      const response = await archiveApi.search(query);
      return response.data.map((entry) => ({
        id: entry.id,
        title: `${entry.entityType} #${entry.entityId}`,
        subtitle: entry.sourceModule,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'calendar'],
    calendar: { dateField: 'archivedAt' },
  },
};
