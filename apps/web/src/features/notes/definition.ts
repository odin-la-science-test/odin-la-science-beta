import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { notesApi, searchByTag } from './api';

const NotesPage = lazy(() => import('./page').then((m) => ({ default: m.NotesPage })));

export const notesModule: ModuleDefinition = {
  id: 'notes',
  moduleKey: 'note',
  translationKey: 'notes.title',
  descriptionKey: 'notes.description',
  icon: 'notebook-pen',
  svgIcon: 'note',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'outils',

  route: {
    path: 'lab/notes',
    element: NotesPage,
  },

  activityPanel: {
    titleKey: 'notes.title',
    icon: 'notebook-pen',
    component: lazy(() => import('./components/notes-panel')),
    priority: 20,
  },

  widgets: [
    {
      id: 'latest-notes',
      titleKey: 'dashboard.widgets.latestNotes',
      icon: 'notebook-pen',
      component: lazy(() =>
        import('./components/latest-notes-widget').then((m) => ({ default: m.LatestNotesWidget })),
      ),
      defaultSize: { w: 3, h: 5 },
      minSize: { w: 2, h: 2 },
      maxSize: { w: 6, h: 8 },
      defaultVisible: true,
    },
  ],

  search: {
    resultTypeKey: 'notes.title',
    resultIcon: 'notebook-pen',
    resultRoute: '/lab/notes',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await notesApi.search(query);
      const results = response.data;
      return results.map((n) => ({
        id: n.id,
        title: n.title,
        subtitle: n.content?.slice(0, 80),
        tags: n.tags.slice(0, 3),
      }));
    },
    searchByTag: async (tag: string): Promise<ModuleSearchResult[]> => {
      // searchByTag unwraps the collection envelope and returns Note[] directly.
      const results = await searchByTag(tag);
      return results.map((n) => ({
        id: n.id,
        title: n.title,
        subtitle: n.tags.join(', '),
        tags: n.tags.slice(0, 3),
      }));
    },
  },

  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
};
