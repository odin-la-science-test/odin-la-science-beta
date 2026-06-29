import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { PlateDetailPanel, PlateEditor } from './components';
import { computePlateStats, getPlateCardConfig, getPlateColumns, usePlateFilters } from './config';
import { useBatchDeletePlates, useMyPlates, useSearchPlates, useUpdatePlate } from './hooks';
import type { MicroPlate, UpdateMicroPlateRequest } from './types';

// ===============================================================
// MICROPLATE PAGE - Hugin Lab microplate module
// Click on a plate opens detail panel with "View wells" button
// which navigates to /lab/microplate/:id (drill-down to wells)
// ===============================================================

export const MicroPlatePage = createCollectionPage<MicroPlate>({
  moduleKey: 'microplate',
  iconName: 'grid-3x3',
  backTo: '/lab',
  translations: (t) => ({
    title: t('microplate.title'),
    searchPlaceholder: t('microplate.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('microplate.emptyTitle'),
    emptyDatabase: t('microplate.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyPlates,
  useSearch: useSearchPlates,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  useFilters: usePlateFilters,
  columns: getPlateColumns,
  cardConfig: getPlateCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateMicroPlateRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdatePlate —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdatePlate()),
  computeStats: computePlateStats,
  renderDetail: ({ item, onClose }) => <PlateDetailPanel plate={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <PlateEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'microplate.newPlate', createTitle: 'microplate.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeletePlates),
  // AgDR-LOCAL-0021 §5 — favorite-label contract: store a HUMAN label (plate name)
  // + a deep-link to the plate's wells page, never the raw numeric id.
  // annotations + signets keep defaulting to moduleKey ('microplate').
  entityActions: {
    favorite: {
      getLabel: (item: MicroPlate) => item.name,
      getRoute: (item: MicroPlate) => `/lab/microplate/${item.id}`,
    },
  },
});
