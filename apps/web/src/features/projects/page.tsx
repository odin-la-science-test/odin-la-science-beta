import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { createCollectionPage } from '@/lib/create-collection-page';

import { ProjectDetailPanel, ProjectEditor } from './components';
import { computeProjectStats, getProjectColumns, useProjectFilters } from './config';
import { useBatchDeleteProjects, useMyProjects, useSearchProjects } from './hooks';
import type { Project } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECTS PAGE - Hugin Lab project management module
// Click on a project opens detail panel with drill-down to milestones/experiments
// ═══════════════════════════════════════════════════════════════════════════

export const ProjectsPage = createCollectionPage<Project>({
  moduleKey: 'project',
  iconName: 'folder-kanban',
  backTo: '/lab',
  translations: (t) => ({
    title: t('projects.title'),
    searchPlaceholder: t('projects.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('projects.emptyTitle'),
    emptyDatabase: t('projects.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyProjects,
  useSearch: useSearchProjects,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  useFilters: useProjectFilters,
  columns: getProjectColumns,
  computeStats: computeProjectStats,
  // AgDR-LOCAL-0021 — declared collection capability (table-only for now); keeps
  // projects on the same paved path as the other carrier modules so the context
  // bar always carries the collection selector + its "+" affordance.
  collection: { views: ['table'] },

  // AgDR-LOCAL-0021 §5: favourite carries a human label (the project name) and a
  // deep-link to the project's detail surface. annotations + signets keep their
  // moduleKey defaults. `getLabel` matches the search `title: p.name` + primary
  // `name` column. The project detail is an in-panel surface opened via the
  // `?selected=ID` query param (consumed by the collection page) — there is no
  // `lab/projects/:id` path route, so the favourite deep-links to that param.
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/projects?selected=${item.id}`,
    },
  },

  renderDetail: ({ item, onClose }) => <ProjectDetailPanel project={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ProjectEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'projects.newProject', createTitle: 'projects.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteProjects),
});
