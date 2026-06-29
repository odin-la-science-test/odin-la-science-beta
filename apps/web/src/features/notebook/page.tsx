import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { createCollectionPage } from '@/lib/create-collection-page';

import { NotebookDetailPanel, NotebookEditor } from './components';
import { ReviewQueueButton } from './components/review-queue-button';
import { computeNotebookStats, getNotebookCardConfig, getNotebookColumns } from './config';
import { useBatchDeleteNotebooks, useMyNotebooks, useSearchNotebooks } from './hooks';
import type { Notebook } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK PAGE - Hugin Lab notebook module
// Click on a notebook opens detail panel with "View entries" button
// which navigates to /lab/notebook/:id (drill-down to entries)
// ═══════════════════════════════════════════════════════════════════════════

export const NotebookPage = createCollectionPage<Notebook>({
  moduleKey: 'notebook',
  iconName: 'book-open',
  backTo: '/lab',
  translations: (t) => ({
    title: t('notebook.title'),
    searchPlaceholder: t('notebook.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('notebook.emptyTitle'),
    emptyDatabase: t('notebook.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyNotebooks,
  useSearch: useSearchNotebooks,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  columns: getNotebookColumns,
  cardConfig: getNotebookCardConfig,
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
  // Entry point to the cross-notebook "to sign" inbox (#482).
  contextBarTrailingSlot: <ReviewQueueButton />,
  computeStats: computeNotebookStats,
  renderDetail: ({ item, onClose }) => <NotebookDetailPanel notebook={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <NotebookEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'notebook.newNotebook', createTitle: 'notebook.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteNotebooks),
  // AgDR-LOCAL-0021 §5 — favorite-label contract: human label (the notebook name,
  // the detail/card/search title field) + the per-id drill-down route (/lab/notebook/:id).
  // annotations + signets keep their default `moduleKey` ('notebook'), so only `favorite` is set.
  entityActions: {
    favorite: {
      getLabel: (item: Notebook) => item.name,
      getRoute: (item: Notebook) => `/lab/notebook/${item.id}`,
    },
  },
});
