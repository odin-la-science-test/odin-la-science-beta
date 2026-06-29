import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { ItemDetail, ItemEditor } from './components';
import { computeItemStats, getItemColumns, getItemExportColumns, useItemFilters } from './config';
import { useBatchDeleteItems, useMyItems, useSearchItems, useUpdateItem } from './hooks';
import type { InventoryItem, UpdateInventoryItemRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// INVENTORY PAGE - Hugin Lab inventory module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const InventoryPage = createCollectionPage<InventoryItem>({
  moduleKey: 'inventory',
  iconName: 'package',
  backTo: '/lab',
  translations: (t) => ({
    title: t('inventory.title'),
    searchPlaceholder: t('inventory.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('inventory.emptyTitle'),
    emptyDatabase: t('inventory.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyItems,
  useSearch: useSearchItems,
  defaultSort: { key: 'name', direction: 'asc' },
  useFilters: useItemFilters,
  columns: getItemColumns,
  computeStats: computeItemStats,
  exportConfig: { getColumns: getItemExportColumns },
  renderDetail: ({ item, onClose, onEdit }) => (
    <ItemDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ItemEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'inventory.newItem', createTitle: 'inventory.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteItems),
  // AgDR-LOCAL-0021 §5 — favourite carries the item name, never a raw numeric id.
  // Detail route base is /lab/inventory (definition.ts resultRoute).
  entityActions: {
    annotations: { entityType: 'inventory-item' },
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/inventory/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'calendar'],
    calendar: { dateField: 'expirationDate' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateInventoryItemRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateItem —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateItem()),
});
