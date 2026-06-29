import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { toast } from '@/hooks';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { CountDetail, CountEditor } from './components';
import { computeCountStats, getCountColumns, getCountExportColumns } from './config';
import { useBatchDeleteCounts, useMyCounts, useSearchCounts, useUpdateCount } from './hooks';
import type { CellCount, UpdateCellCountRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL COUNT PAGE - Hugin Lab cell counting module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

/** Hook returning a batch-delete handler for cell counts */
function useCountsBatchDelete() {
  const { t } = useTranslation();
  const mutation = useBatchDeleteCounts();

  return useCallback(
    (ids: Set<string | number>) => {
      const numericIds = [...ids].map(Number);
      mutation.mutate(numericIds, {
        onSuccess: () => {
          toast({ title: t('common.batchDeleteSuccess', { count: numericIds.length }) });
        },
        onError: () => {
          toast({ title: t('common.batchDeleteError'), variant: 'destructive' });
        },
      });
    },
    [mutation, t],
  );
}

export const CellCountPage = createCollectionPage<CellCount>({
  moduleKey: 'cell-count',
  iconName: 'microscope',
  backTo: '/lab',
  translations: (t) => ({
    title: t('cellCount.title'),
    searchPlaceholder: t('cellCount.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('cellCount.emptyTitle'),
    emptyDatabase: t('cellCount.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyCounts,
  useSearch: useSearchCounts,
  defaultSort: { key: 'date', direction: 'desc' },
  columns: getCountColumns,
  computeStats: computeCountStats,
  exportConfig: { getColumns: getCountExportColumns },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'calendar'],
    calendar: { dateField: 'date' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateCellCountRequest>({ sampleId: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateCount —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateCount()),
  renderDetail: ({ item, onClose, onEdit }) => (
    <CountDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <CountEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'cellCount.newItem', createTitle: 'cellCount.createTitle' },
  hasEdit: false,
  useBatchDelete: useCountsBatchDelete,
  // AgDR-LOCAL-0021 §5 — favorite-label contract: a favourited count stores a
  // human label (its sampleId, shown in the detail title / search result, with a
  // `#<id>` fallback when the optional sampleId is missing) + a deep link to its
  // per-id detail route, never the raw numeric id. annotations + signets keep the
  // default moduleKey ('cell-count'), so they are omitted.
  entityActions: {
    favorite: {
      getLabel: (item: CellCount) => item.sampleId ?? `#${item.id}`,
      getRoute: (item: CellCount) => `/lab/cell-count/${item.id}`,
    },
  },
});
