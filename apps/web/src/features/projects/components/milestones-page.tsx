import { createDrilldownPage } from '@/lib/create-drilldown-page';
import { defineEditable } from '@/lib/module-registry/types';

import { getMilestoneColumns } from '../config';
import { useProjectDetail, useProjectMilestones, useUpdateMilestone } from '../hooks';
import type { Milestone, Project, UpdateMilestoneRequest } from '../types';
import { MilestoneDetailPanel } from './milestone-detail';
import { MilestoneEditor } from './milestone-editor';

// ═══════════════════════════════════════════════════════════════════════════
// MILESTONES PAGE - Drill-down page listing milestones of a project
// ═══════════════════════════════════════════════════════════════════════════

export const MilestonesPage = createDrilldownPage<Project, Milestone>({
  moduleKey: 'project-milestones',
  icon: 'milestone',
  parentRoute: '/lab/projects',

  useParentDetail: useProjectDetail,
  getParentName: (p) => p.name,

  useData: useProjectMilestones,
  columns: getMilestoneColumns,
  defaultSort: { key: 'dueDate', direction: 'asc' },
  // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
  collection: {
    views: ['table'],
    editable: { fields: defineEditable<UpdateMilestoneRequest>({ name: true }) },
  },
  // In-view edit channel (AgDR-LOCAL-0021 §3). useUpdateMilestone has a
  // {milestoneId,data} shape, so it is adapted inline here rather than via buildFieldPatch.
  useFieldPatch: (parentId) => {
    const update = useUpdateMilestone(parentId);
    return (item, fields) =>
      update.mutate({
        milestoneId: item.id,
        data: fields as unknown as Parameters<typeof update.mutate>[0]['data'],
      });
  },

  // AgDR-LOCAL-0021 §5: favourite carries a human label (the milestone name) and a
  // deep-link to the milestone's project milestones-page (milestones have no standalone
  // detail route — they open in the side panel of `/lab/projects/:projectId/milestones`).
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/projects/${item.projectId}/milestones`,
    },
  },

  renderDetail: ({ item, onClose }) => <MilestoneDetailPanel milestone={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <MilestoneEditor
      onSaved={onSaved}
      onCancel={onCancel}
      moduleKey={moduleKey}
      parentId={parentId}
    />
  ),
  newItemConfig: {
    labelKey: 'projects.milestone.newMilestone',
    createTitle: 'projects.milestone.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('projects.milestones')}` : t('projects.milestones'),
    searchPlaceholder: t('projects.milestone.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('projects.milestone.emptyTitle'),
    emptyDatabase: t('projects.milestone.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
