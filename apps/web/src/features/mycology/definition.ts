import { lazy } from 'react';

import { MUNIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { mycologyApi } from './api';
import { FungusOverviewPanel } from './components/fungus-overview-panel';
import { MYCOLOGY_ACCENT } from './config';

const MycologyPage = lazy(() => import('./page').then((m) => ({ default: m.MycologyPage })));

export const mycologyModule: ModuleDefinition = {
  id: 'mycology',
  moduleKey: 'mycology',
  entitySlug: 'fungus', // entity slug ≠ module key (LOCAL-0008 morph map / AgDR-0231)
  translationKey: 'mycology.title',
  descriptionKey: 'mycology.description',
  icon: 'leaf',
  svgIcon: 'mycology',
  accentColor: MUNIN_PRIMARY,
  platform: 'atlas',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'sciences',
  guestAccess: 'read',

  route: {
    path: 'atlas/mycology',
    element: MycologyPage,
  },

  search: {
    resultTypeKey: 'mycology.title',
    resultIcon: 'leaf',
    resultRoute: '/atlas/mycology',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await mycologyApi.search(query);
      return response.data.map((f) => ({
        id: f.id,
        title: f.species,
        subtitle: f.type,
        tags: f.secondaryMetabolites?.slice(0, 3),
      }));
    },
  },

  bottomPanelTabs: [
    {
      id: 'mycology-fungus-overview',
      labelKey: 'bottomPanel.fungusOverview.tab',
      icon: 'leaf',
      moduleKey: 'mycology',
      accentColor: MYCOLOGY_ACCENT,
      component: FungusOverviewPanel,
      priority: 5,
    },
  ],

  settings: [
    {
      titleKey: 'mycology.settings.title',
      fields: [
        {
          key: 'mycology.scoreFormat',
          type: 'select',
          labelKey: 'mycology.settings.scoreFormat',
          defaultValue: 'percent',
          options: [
            { value: 'percent', labelKey: 'mycology.settings.scorePercent' },
            { value: 'fraction', labelKey: 'mycology.settings.scoreFraction' },
          ],
        },
        {
          key: 'mycology.maxResults',
          type: 'number',
          labelKey: 'mycology.settings.maxResults',
          defaultValue: 10,
          min: 3,
          max: 50,
        },
      ],
    },
  ],
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
};
