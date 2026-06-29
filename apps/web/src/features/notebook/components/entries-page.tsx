// Importing graph-view registers the `graph` custom view at load-time
// (AgDR-0232 / AgDR-LOCAL-0037 §6, mirroring the AgDR-0207 trip-wire (a) path)
// before the collection toggle renders its option.
import { GRAPH_VIEW_ID } from '@/components/modules/views/graph-view';
import { createDrilldownPage } from '@/lib/create-drilldown-page';
import { defineEditable } from '@/lib/module-registry/types';

import { getEntryCardConfig, getEntryColumns } from '../config';
import { useNotebookDetail, useNotebookEntries, useUpdateEntry } from '../hooks';
import type { Notebook, NotebookEntry, UpdateNotebookEntryRequest } from '../types';
import { EntryDetailPanel } from './entry-detail';
import { EntryEditor } from './entry-editor';

// ═══════════════════════════════════════════════════════════════════════════
// ENTRIES PAGE - Drill-down page listing entries of a specific notebook
// ═══════════════════════════════════════════════════════════════════════════

export const EntriesPage = createDrilldownPage<Notebook, NotebookEntry>({
  moduleKey: 'notebook-entries',
  icon: 'file-text',
  parentRoute: '/lab/notebook',

  useParentDetail: useNotebookDetail,
  getParentName: (nb) => nb.name,

  useData: useNotebookEntries,
  columns: getEntryColumns,
  cardConfig: getEntryCardConfig,
  defaultSort: { key: 'entryDate', direction: 'desc' },
  // AgDR-LOCAL-0021 + AgDR-LOCAL-0037 §1,§6: standard views + the `graph` custom
  // view over `notebook-entry` provenance edges (notebook-entry→sop / →oos-alert,
  // realizing LOCAL-0011 trip-wire (h)). The edges are an external
  // (entityType, entityId) overlay — never an FK/UPDATE on a SIGNED entry (§3).
  collection: {
    views: ['table', 'cards', 'kanban', 'calendar'],
    customViews: [GRAPH_VIEW_ID],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'entryDate' },
    graph: { entityType: 'notebook-entry', labelField: 'title' },
    // AgDR-LOCAL-0021 §3 + AgDR-LOCAL-0011: the title is in-cell editable ONLY while
    // the entry is DRAFT; IN_REVIEW / SIGNED are read-only (the DB trigger is the
    // binding guard — 21 CFR Part 11). The Kanban drag is likewise status-gated.
    editable: {
      fields: defineEditable<UpdateNotebookEntryRequest>({
        title: { kind: 'text', readOnly: (item) => (item as NotebookEntry).status !== 'DRAFT' },
      }),
    },
  },
  // In-view edit channel (AgDR-LOCAL-0021 §3). useUpdateEntry has an {entryId,data}
  // shape, so it is adapted inline here rather than via buildFieldPatch.
  useFieldPatch: (parentId) => {
    const update = useUpdateEntry(parentId);
    return (item, fields) =>
      update.mutate({
        entryId: item.id,
        data: fields as unknown as Parameters<typeof update.mutate>[0]['data'],
      });
  },
  // AgDR-LOCAL-0021 §5: favourite-label contract. A notebook entry has no
  // standalone per-id detail route — it is rendered in its parent notebook's
  // entries drill-down page — so getRoute deep-links to that page via the
  // notebookId FK (same pattern as the sibling milestones/experiments/expenses/
  // nodes drill-down pages). getLabel uses the human `title`, never the raw id.
  // annotations + signets are omitted, so they default-on to moduleKey.
  entityActions: {
    favorite: {
      getLabel: (item: NotebookEntry) => item.title,
      getRoute: (item: NotebookEntry) => `/lab/notebook/${item.notebookId}`,
    },
  },

  renderDetail: ({ item, onClose }) => <EntryDetailPanel entry={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <EntryEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} parentId={parentId} />
  ),
  newItemConfig: {
    labelKey: 'notebook.entry.newEntry',
    createTitle: 'notebook.entry.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('notebook.entries')}` : t('notebook.entries'),
    searchPlaceholder: t('notebook.entry.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('notebook.entry.emptyTitle'),
    emptyDatabase: t('notebook.entry.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
