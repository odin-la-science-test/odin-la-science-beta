// Importing graph-view registers the `graph` custom view at load-time
// (AgDR-0232 / AgDR-LOCAL-0037 §6, mirroring the AgDR-0207 trip-wire (a) path)
// before the collection toggle renders its option.
import { GRAPH_VIEW_ID } from '@/components/modules/views/graph-view';
import { createDrilldownPage } from '@/lib/create-drilldown-page';
import { defineEditable } from '@/lib/module-registry/types';

import { getExperimentColumns } from '../config';
import { useProjectDetail, useProjectExperiments, useUpdateExperiment } from '../hooks';
import type { Experiment, KanbanStatus, Project, UpdateExperimentRequest } from '../types';
import { ExperimentDetailPanel } from './experiment-detail';
import { ExperimentEditor } from './experiment-editor';

// ═══════════════════════════════════════════════════════════════════════════
// EXPERIMENTS PAGE — Drill-down page listing experiments of a project.
// Table / Kanban / Gantt are the declared collection capability (AgDR-LOCAL-0021):
// the generic view system renders the toggle, the views, and (via useKanbanMove)
// drag-and-drop status changes on the Kanban board. No bespoke view components.
// ═══════════════════════════════════════════════════════════════════════════

export const ExperimentsPage = createDrilldownPage<Project, Experiment>({
  moduleKey: 'project-experiments',
  icon: 'flask-conical',
  parentRoute: '/lab/projects',

  useParentDetail: useProjectDetail,
  getParentName: (p) => p.name,

  useData: useProjectExperiments,
  columns: getExperimentColumns,
  defaultSort: { key: 'startDate', direction: 'desc' },

  // AgDR-LOCAL-0021 — declared views + field mappings + Kanban drag-to-move.
  // AgDR-LOCAL-0037 §1,§5,§6: the experiment dependency surface — the `graph`
  // custom view over `project-milestone→experiment` dependency edges (the
  // Gantt/PERT DAG the projects module already exposes as a Gantt view).
  collection: {
    views: ['table', 'kanban', 'gantt'],
    customViews: [GRAPH_VIEW_ID],
    kanban: { statusField: 'kanbanStatus', statuses: ['TODO', 'IN_PROGRESS', 'DONE'] },
    gantt: { startField: 'startDate', endField: 'endDate' },
    graph: { entityType: 'experiment', labelField: 'name' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateExperimentRequest>({ name: true }) },
  },
  // In-view edit channel (AgDR-LOCAL-0021 §3). useUpdateExperiment has an
  // {experimentId,data} shape, so it is adapted inline here rather than via
  // buildFieldPatch.
  useFieldPatch: (parentId) => {
    const update = useUpdateExperiment(parentId);
    return (item, fields) =>
      update.mutate({
        experimentId: item.id,
        data: fields as unknown as Parameters<typeof update.mutate>[0]['data'],
      });
  },
  useKanbanMove: (projectId) => {
    const update = useUpdateExperiment(projectId);
    return (experiment, newStatus) =>
      update.mutate({
        experimentId: experiment.id,
        data: { kanbanStatus: newStatus as KanbanStatus },
      });
  },

  // AgDR-LOCAL-0021 §5 — favorite contract. The experiment opens in a side panel
  // inside its project's experiments drill-down; the deep-link route is therefore
  // the parent project's experiments page (no standalone /experiments/:id route
  // exists, see definition.ts). Label is the human name shown in the detail title.
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/projects/${item.projectId}/experiments`,
    },
  },

  renderDetail: ({ item, onClose }) => (
    <ExperimentDetailPanel experiment={item} onClose={onClose} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <ExperimentEditor
      onSaved={onSaved}
      onCancel={onCancel}
      moduleKey={moduleKey}
      parentId={parentId}
    />
  ),
  newItemConfig: {
    labelKey: 'projects.experiment.newExperiment',
    createTitle: 'projects.experiment.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('projects.experiments')}` : t('projects.experiments'),
    searchPlaceholder: t('projects.experiment.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('projects.experiment.emptyTitle'),
    emptyDatabase: t('projects.experiment.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
