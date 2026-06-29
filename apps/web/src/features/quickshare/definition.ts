import { lazy } from 'react';
import i18n from 'i18next';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { quickShareApi } from './api';

const QuickSharePage = lazy(() => import('./page').then((m) => ({ default: m.QuickSharePage })));
const SharedViewPage = lazy(() =>
  import('./public-page').then((m) => ({ default: m.SharedViewPage })),
);

export const quickshareModule: ModuleDefinition = {
  id: 'quickshare',
  moduleKey: 'quickshare',
  translationKey: 'quickshare.title',
  descriptionKey: 'quickshare.description',
  icon: 'share-2',
  svgIcon: 'quickshare',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'communication',

  route: {
    path: 'lab/quickshare',
    element: QuickSharePage,
    children: [
      {
        path: 's/:code',
        element: SharedViewPage,
        public: true,
      },
    ],
  },

  search: {
    resultTypeKey: 'quickshare.title',
    resultIcon: 'share-2',
    resultRoute: '/lab/quickshare',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await quickShareApi.search(query);
      return response.data.map((s) => {
        const fileCountKey = s.files.length === 1 ? 'quickshare.file' : 'quickshare.files';
        const subtitle =
          s.type === 'TEXT'
            ? i18n.t('quickshare.typeText')
            : `${s.files.length} ${i18n.t(fileCountKey)}`;
        return {
          id: s.id,
          title: s.title ?? i18n.t('quickshare.untitledShare'),
          subtitle,
        };
      });
    },
  },

  settings: [
    {
      titleKey: 'quickshare.settings.title',
      fields: [
        {
          key: 'quickshare.defaultExpiration',
          type: 'select',
          labelKey: 'quickshare.settings.defaultExpiration',
          defaultValue: '24h',
          options: [
            { value: '1h', labelKey: 'quickshare.settings.expiration1h' },
            { value: '24h', labelKey: 'quickshare.settings.expiration24h' },
            { value: '7d', labelKey: 'quickshare.settings.expiration7d' },
            { value: 'never', labelKey: 'quickshare.settings.expirationNever' },
          ],
        },
        {
          key: 'quickshare.defaultMaxDownloads',
          type: 'number',
          labelKey: 'quickshare.settings.defaultMaxDownloads',
          defaultValue: 0,
          min: 0,
          max: 1000,
        },
      ],
    },
  ],

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards', 'calendar'], calendar: { dateField: 'expiresAt' } },
};
