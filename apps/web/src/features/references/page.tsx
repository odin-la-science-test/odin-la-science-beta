import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { ReferenceDetail, ReferenceEditor } from './components';
import {
  computeReferenceStats,
  getReferenceColumns,
  getReferenceExportColumns,
  useReferenceFilters,
} from './config';
import {
  useBatchDeleteReferences,
  useMyReferences,
  useSearchReferences,
  useUpdateReference,
} from './hooks';
import type { Reference, UpdateReferenceRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCES PAGE - Hugin Lab bibliographic references module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const ReferencesPage = createCollectionPage<Reference>({
  moduleKey: 'reference',
  iconName: 'book-marked',
  backTo: '/lab',
  translations: (t) => ({
    title: t('references.title'),
    searchPlaceholder: t('references.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('references.emptyTitle'),
    emptyDatabase: t('references.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyReferences,
  useSearch: useSearchReferences,
  defaultSort: { key: 'title', direction: 'asc' },
  useFilters: useReferenceFilters,
  columns: getReferenceColumns,
  computeStats: computeReferenceStats,
  exportConfig: { getColumns: getReferenceExportColumns },
  renderDetail: ({ item, onClose, onEdit }) => (
    <ReferenceDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ReferenceEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'references.newItem', createTitle: 'references.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteReferences),
  // AgDR-LOCAL-0021 §5 — favourite carries the reference title, never a raw
  // numeric id. Detail route base is /lab/references (definition.ts resultRoute).
  entityActions: {
    annotations: { entityType: 'reference' },
    favorite: {
      getLabel: (item) => item.title,
      getRoute: (item) => `/lab/references/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateReferenceRequest>({ title: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateReference —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateReference()),
});
