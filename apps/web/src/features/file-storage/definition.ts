import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition } from '@/lib/module-registry/types';

import { fileStorageApi } from './api';

const FileStoragePage = lazy(() => import('./page').then((m) => ({ default: m.FileStoragePage })));

export const fileStorageModule: ModuleDefinition = {
  id: 'file-storage',
  moduleKey: 'file-storage',
  translationKey: 'fileStorage.title',
  descriptionKey: 'fileStorage.description',
  icon: 'cloud',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'shared-service',

  route: {
    path: 'lab/files',
    element: FileStoragePage,
  },

  search: {
    resultTypeKey: 'fileStorage.title',
    resultIcon: 'cloud',
    resultRoute: '/lab/files',
    search: async (query) => {
      const response = await fileStorageApi.search(query);
      return response.data.map((item) => ({
        id: item.id,
        title: item.name,
        subtitle: item.formattedSize,
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
  },
};
