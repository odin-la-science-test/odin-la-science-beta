import { EquipmentDtoStatus } from '@/api/generated/schemas';
import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { EquipmentDetail, EquipmentEditor } from './components';
import {
  computeEquipmentStats,
  getEquipmentCardConfig,
  getEquipmentColumns,
  getEquipmentExportColumns,
  getEquipmentFilters,
} from './config';
import {
  useBatchDeleteEquipment,
  useMyEquipment,
  useSearchEquipment,
  useUpdateEquipment,
} from './hooks';
import type { Equipment, UpdateEquipmentRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT PAGE - Hugin Lab equipment module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const EquipmentPage = createCollectionPage<Equipment>({
  moduleKey: 'equipment',
  iconName: 'wrench',
  backTo: '/lab',
  translations: (t) => ({
    title: t('equipment.title'),
    searchPlaceholder: t('equipment.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('equipment.emptyTitle'),
    emptyDatabase: t('equipment.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyEquipment,
  useSearch: useSearchEquipment,
  defaultSort: { key: 'name', direction: 'asc' },
  filters: getEquipmentFilters,
  columns: getEquipmentColumns,
  cardConfig: getEquipmentCardConfig,
  computeStats: computeEquipmentStats,
  exportConfig: { getColumns: getEquipmentExportColumns },
  renderDetail: ({ item, onClose, onEdit }) => (
    <EquipmentDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <EquipmentEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'equipment.newItem', createTitle: 'equipment.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteEquipment),
  // AgDR-LOCAL-0021 §5: favorite-label contract — human label (name) + deep-link
  // route, never the raw id. annotations + signets default-on to moduleKey.
  entityActions: {
    favorite: {
      getLabel: (item: Equipment) => item.name,
      getRoute: (item: Equipment) => `/lab/equipment/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban', 'calendar'],
    kanban: {
      statusField: 'status',
      statuses: Object.values(EquipmentDtoStatus),
    },
    calendar: { dateField: 'nextMaintenanceDate' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateEquipmentRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateEquipment —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateEquipment()),
});
