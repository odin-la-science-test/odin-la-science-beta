import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { notebookApi } from './api';

const NotebookPage = lazy(() => import('./page').then((m) => ({ default: m.NotebookPage })));

export const notebookModule: ModuleDefinition = {
  id: 'notebook',
  moduleKey: 'notebook',
  translationKey: 'notebook.title',
  descriptionKey: 'notebook.description',
  icon: 'book-open',
  svgIcon: 'notebook',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'outils',

  route: {
    path: 'lab/notebook',
    element: NotebookPage,
    children: [
      // Static path before the `:id` param route — the cross-notebook
      // "to sign" inbox (#482, AgDR-LOCAL-0011).
      {
        path: 'lab/notebook/to-sign',
        element: lazy(() =>
          import('./components/review-queue-page').then((m) => ({ default: m.ReviewQueuePage })),
        ),
      },
      {
        // Per-entry block canvas (Stitch-style typed blocks + visual links).
        path: 'lab/notebook/:id/canvas/:entryId',
        element: lazy(() =>
          import('./components/notebook-canvas-page').then((m) => ({
            default: m.NotebookCanvasPage,
          })),
        ),
      },
      {
        path: 'lab/notebook/:id',
        element: lazy(() =>
          import('./components/entries-page').then((m) => ({ default: m.EntriesPage })),
        ),
      },
    ],
  },

  search: {
    resultTypeKey: 'notebook.title',
    resultIcon: 'book-open',
    resultRoute: '/lab/notebook',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await notebookApi.search(query);
      const results = response.data;
      return results.map((nb) => ({
        id: nb.id,
        title: nb.name,
        subtitle: nb.description?.slice(0, 80),
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
};
