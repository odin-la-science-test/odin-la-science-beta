// Importing graph-view registers the `graph` custom view at load-time
// (AgDR-0232 / AgDR-LOCAL-0037 §6, mirroring the AgDR-0207 trip-wire (a) path)
// before the collection toggle renders its option.
import { GRAPH_VIEW_ID } from '@/components/modules/views/graph-view';
import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { CultureDetailPanel, CultureEditor } from './components';
import {
  computeCultureStats,
  getCultureCardConfig,
  getCultureColumns,
  useCultureFilters,
} from './config';
import {
  useBatchDeleteCultures,
  useCultureFieldPatch,
  useMyCultures,
  useSearchCultures,
} from './hooks';
import type { CellCulture, UpdateCellCultureRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL CULTURE PAGE - Hugin Lab cell culture tracking module
// Click on a culture opens detail panel with "View passages" / "View cryo"
// which navigate to drill-down pages
// ═══════════════════════════════════════════════════════════════════════════

export const CellCulturePage = createCollectionPage<CellCulture>({
  moduleKey: 'cell-culture',
  iconName: 'flask-conical',
  backTo: '/lab',
  translations: (t) => ({
    title: t('cellCulture.title'),
    searchPlaceholder: t('cellCulture.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('cellCulture.emptyTitle'),
    emptyDatabase: t('cellCulture.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyCultures,
  useSearch: useSearchCultures,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  useFilters: useCultureFilters,
  columns: getCultureColumns,
  cardConfig: getCultureCardConfig,
  // AgDR-LOCAL-0021 + AgDR-LOCAL-0037 §1,§6: standard views + the `graph` custom
  // view over `cell-culture` derivation edges (`derived-from` cryo/passage lineage —
  // a culture's ancestry is a graph by nature). The culture is the labelled node
  // (`name`); the cross-culture lineage renders as edges.
  collection: {
    views: ['table', 'cards', 'kanban', 'calendar'],
    customViews: [GRAPH_VIEW_ID],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'nextPassageDate' },
    graph: { entityType: 'cell-culture', labelField: 'name' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateCellCultureRequest>({ name: true }) },
  },
  // The unified in-view patch channel — ready-made from createCrudHooks (optimistic
  // + reversible), so no per-page buildFieldPatch wrapper (AgDR-LOCAL-0021 §3).
  useFieldPatch: useCultureFieldPatch,
  computeStats: computeCultureStats,
  renderDetail: ({ item, onClose }) => <CultureDetailPanel culture={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <CultureEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'cellCulture.newCulture', createTitle: 'cellCulture.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteCultures),
  // AgDR-LOCAL-0021 §5 — favorite-label contract: a favourited culture stores a
  // human label (its name, shown in the detail title / search result) + a deep
  // link to its per-id detail route, never the raw numeric id. annotations +
  // signets keep the default moduleKey ('cell-culture'), so they are omitted.
  entityActions: {
    favorite: {
      getLabel: (item: CellCulture) => item.name,
      getRoute: (item: CellCulture) => `/lab/cell-culture/${item.id}`,
    },
  },
});
