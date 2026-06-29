import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { LocationDetail, LocationEditor } from './components';
import {
  computeLocationStats,
  getLocationColumns,
  getLocationExportColumns,
  useLocationFilters,
} from './config';
import { useMyLocations, useSearchLocations, useUpdateLocation } from './hooks';
import type { StorageLocation, UpdateStorageLocationRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE PAGE - Hugin Lab storage locations module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const StoragePage = createCollectionPage<StorageLocation>({
  moduleKey: 'storage-location',
  iconName: 'map-pin',
  backTo: '/lab',
  translations: (t) => ({
    title: t('storage.title'),
    searchPlaceholder: t('storage.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('storage.emptyTitle'),
    emptyDatabase: t('storage.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyLocations,
  useSearch: useSearchLocations,
  defaultSort: { key: 'name', direction: 'asc' },
  useFilters: useLocationFilters,
  columns: getLocationColumns,
  computeStats: computeLocationStats,
  exportConfig: { getColumns: getLocationExportColumns },
  renderDetail: ({ item, onClose, onEdit }) => (
    <LocationDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <LocationEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'storage.newItem', createTitle: 'storage.createTitle' },
  hasEdit: false,
  // AgDR-LOCAL-0021 §5 — favourite carries the location name, never a raw
  // numeric id. Detail route base is /lab/storage (definition.ts resultRoute).
  entityActions: {
    annotations: { entityType: 'storage-location' },
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/storage/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
    editable: { fields: defineEditable<UpdateStorageLocationRequest>({ name: true }) },
  },
  useFieldPatch: () => buildFieldPatch(useUpdateLocation()),
});
