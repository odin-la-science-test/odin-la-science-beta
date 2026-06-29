import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { projectsApi } from './api';

const ProjectsPage = lazy(() => import('./page').then((m) => ({ default: m.ProjectsPage })));

export const projectsModule: ModuleDefinition = {
  id: 'projects',
  moduleKey: 'project',
  translationKey: 'projects.title',
  descriptionKey: 'projects.description',
  icon: 'folder-kanban',
  svgIcon: 'project',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'organisation',

  route: {
    path: 'lab/projects',
    element: ProjectsPage,
    children: [
      {
        path: 'lab/projects/:id/milestones',
        element: lazy(() =>
          import('./components/milestones-page').then((m) => ({ default: m.MilestonesPage })),
        ),
      },
      {
        path: 'lab/projects/:id/experiments',
        element: lazy(() =>
          import('./components/experiments-page').then((m) => ({ default: m.ExperimentsPage })),
        ),
      },
    ],
  },

  search: {
    resultTypeKey: 'projects.title',
    resultIcon: 'folder-kanban',
    resultRoute: '/lab/projects',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await projectsApi.search(query);
      const results = response.data;
      return results.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: p.description?.slice(0, 80),
      }));
    },
  },

  // AgDR-LOCAL-0021 — declared collection capability (mirrors page.tsx; table-only).
  collection: { views: ['table'] },
};
