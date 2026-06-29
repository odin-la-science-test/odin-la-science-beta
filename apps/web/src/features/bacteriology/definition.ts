import { lazy } from 'react';

import { MUNIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { bacteriologyApi } from './api';
import { GramOverviewPanel } from './components/gram-overview-panel';
import { BACTERIOLOGY_ACCENT } from './config';

const BacteriologyPage = lazy(() =>
  import('./page').then((m) => ({ default: m.BacteriologyPage })),
);

export const bacteriologyModule: ModuleDefinition = {
  id: 'bacteriology',
  moduleKey: 'bacteriology',
  entitySlug: 'bacterium', // entity slug ≠ module key (LOCAL-0008 morph map / AgDR-0231)
  translationKey: 'bacteriology.title',
  descriptionKey: 'bacteriology.description',
  icon: 'bug',
  svgIcon: 'bacteriology',
  accentColor: MUNIN_PRIMARY,
  platform: 'atlas',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'sciences',
  guestAccess: 'read',

  route: {
    path: 'atlas/bacteriology',
    element: BacteriologyPage,
  },

  search: {
    resultTypeKey: 'bacteriology.title',
    resultIcon: 'bug',
    resultRoute: '/atlas/bacteriology',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await bacteriologyApi.search(query);
      return response.data.map((b) => ({
        id: b.id,
        title: b.species,
        subtitle: b.strain ?? undefined,
        tags: b.resistanceGenes.slice(0, 3),
      }));
    },
  },

  bottomPanelTabs: [
    {
      id: 'bacteriology-gram-overview',
      labelKey: 'bottomPanel.gramOverview.tab',
      icon: 'bug',
      moduleKey: 'bacteriology',
      accentColor: BACTERIOLOGY_ACCENT,
      component: GramOverviewPanel,
      priority: 5,
    },
  ],

  settings: [
    {
      titleKey: 'bacteriology.settings.title',
      fields: [
        {
          key: 'bacteriology.scoreFormat',
          type: 'select',
          labelKey: 'bacteriology.settings.scoreFormat',
          defaultValue: 'percent',
          options: [
            { value: 'percent', labelKey: 'bacteriology.settings.scorePercent' },
            { value: 'fraction', labelKey: 'bacteriology.settings.scoreFraction' },
          ],
        },
        {
          key: 'bacteriology.maxResults',
          type: 'number',
          labelKey: 'bacteriology.settings.maxResults',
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
