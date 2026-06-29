import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { ProcedureDetail, ProcedureEditor } from './components';
import { computeProcedureStats, getProcedureColumns, useProcedureFilters } from './config';
import {
  useBatchDeleteProcedures,
  useMyProcedures,
  useSearchProcedures,
  useUpdateProcedure,
} from './hooks';
import type { StandardProcedure, UpdateStandardProcedureRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SOP PAGE - Hugin Lab standard operating procedures module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const SopPage = createCollectionPage<StandardProcedure>({
  moduleKey: 'sop',
  iconName: 'file-check',
  backTo: '/lab',
  translations: (t) => ({
    title: t('sop.title'),
    searchPlaceholder: t('sop.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('sop.emptyTitle'),
    emptyDatabase: t('sop.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyProcedures,
  useSearch: useSearchProcedures,
  defaultSort: { key: 'title', direction: 'asc' },
  useFilters: useProcedureFilters,
  columns: getProcedureColumns,
  computeStats: computeProcedureStats,
  renderDetail: ({ item, onClose, onEdit }) => (
    <ProcedureDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ProcedureEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'sop.newProcedure', createTitle: 'sop.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteProcedures),
  // AgDR-LOCAL-0021 §5 — favourite carries the procedure title, never a raw
  // numeric id. Detail route base is /lab/sop (definition.ts resultRoute).
  entityActions: {
    annotations: { entityType: 'sop-procedure' },
    favorite: {
      getLabel: (item) => item.title,
      getRoute: (item) => `/lab/sop/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban'],
    kanban: { statusField: 'status' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateStandardProcedureRequest>({ title: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateProcedure —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateProcedure()),
});
