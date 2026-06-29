import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { SupplierDetail, SupplierEditor } from './components';
import { computeSupplierStats, getSupplierColumns } from './config';
import {
  useBatchDeleteSuppliers,
  useMySuppliers,
  useSearchSuppliers,
  useUpdateSupplier,
} from './hooks';
import type { Supplier, UpdateSupplierRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIERS PAGE - Hugin Lab suppliers module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const SuppliersPage = createCollectionPage<Supplier>({
  moduleKey: 'supplier',
  iconName: 'truck',
  backTo: '/lab',
  translations: (t) => ({
    title: t('suppliers.title'),
    searchPlaceholder: t('suppliers.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('suppliers.emptyTitle'),
    emptyDatabase: t('suppliers.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMySuppliers,
  useSearch: useSearchSuppliers,
  defaultSort: { key: 'name', direction: 'asc' },
  columns: getSupplierColumns,
  computeStats: computeSupplierStats,
  renderDetail: ({ item, onClose, onEdit }) => (
    <SupplierDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <SupplierEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'suppliers.newItem', createTitle: 'suppliers.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteSuppliers),
  entityActions: {
    annotations: { entityType: 'supplier' },
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/suppliers/${item.id}`,
    },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateSupplier —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateSupplier()),
  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateSupplierRequest>({ name: true }) },
  },
});
