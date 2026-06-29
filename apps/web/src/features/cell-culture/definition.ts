import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { cellCultureApi } from './api';

const CellCulturePage = lazy(() => import('./page').then((m) => ({ default: m.CellCulturePage })));

export const cellCultureModule: ModuleDefinition = {
  id: 'cell-culture',
  moduleKey: 'cell-culture',
  translationKey: 'cellCulture.title',
  descriptionKey: 'cellCulture.description',
  icon: 'flask-conical',
  svgIcon: 'cell-culture',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'labo',

  route: {
    path: 'lab/cell-culture',
    element: CellCulturePage,
    children: [
      {
        path: 'lab/cell-culture/:id/passages',
        element: lazy(() =>
          import('./components/passages-page').then((m) => ({ default: m.PassagesPage })),
        ),
      },
      {
        path: 'lab/cell-culture/:id/cryo',
        element: lazy(() =>
          import('./components/cryo-samples-page').then((m) => ({ default: m.CryoSamplesPage })),
        ),
      },
    ],
  },

  search: {
    resultTypeKey: 'cellCulture.title',
    resultIcon: 'flask-conical',
    resultRoute: '/lab/cell-culture',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await cellCultureApi.search(query);
      const results = response.data;
      return results.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: c.species ?? c.strain ?? undefined,
      }));
    },
  },

  // AgDR-LOCAL-0021 + AgDR-LOCAL-0037 §1,§6 — must mirror the page.tsx collection
  // (the rendered capability). The `graph` view (id literal, NOT imported here: the
  // registration trigger lives in the lazy page.tsx, so the registry bootstrap that
  // eagerly imports this definition stays free of the view chunk) renders
  // `cell-culture` derivation/lineage edges; `name` is the node label.
  collection: {
    views: ['table', 'cards', 'kanban', 'calendar'],
    customViews: ['graph'],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'nextPassageDate' },
    graph: { entityType: 'cell-culture', labelField: 'name' },
  },
};
