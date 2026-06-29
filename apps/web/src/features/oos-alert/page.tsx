import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { toast } from '@/hooks';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { AlertDetail, AlertEditor } from './components';
import { computeAlertStats, getAlertColumns, useAlertFilters } from './config';
import { useBatchDeleteAlerts, useMyAlerts, useSearchAlerts, useUpdateAlert } from './hooks';
import type { OutOfSpecAlert, UpdateOutOfSpecAlertRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// OOS ALERT PAGE - Hugin Lab out-of-spec alerts module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

/** Hook returning a batch-delete handler for OOS alerts */
function useAlertsBatchDelete() {
  const { t } = useTranslation();
  const mutation = useBatchDeleteAlerts();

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

export const OosAlertPage = createCollectionPage<OutOfSpecAlert>({
  moduleKey: 'oos-alert',
  iconName: 'alert-triangle',
  backTo: '/lab',
  translations: (t) => ({
    title: t('oosAlert.title'),
    searchPlaceholder: t('oosAlert.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('oosAlert.emptyTitle'),
    emptyDatabase: t('oosAlert.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyAlerts,
  useSearch: useSearchAlerts,
  defaultSort: { key: 'detectedAt', direction: 'desc' },
  useFilters: useAlertFilters,
  columns: getAlertColumns,
  computeStats: computeAlertStats,
  renderDetail: ({ item, onClose, onEdit }) => (
    <AlertDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <AlertEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'oosAlert.newAlert', createTitle: 'oosAlert.createTitle' },
  hasEdit: false,
  useBatchDelete: useAlertsBatchDelete,
  // AgDR-LOCAL-0021 §5: favorite-label contract — favourite carries the human
  // out-of-spec parameter (the detail-panel + search-result title) + a deep-link,
  // never the raw numeric id. The module is a flat collection (no per-id child
  // route), so the deep-link uses the `?selected=ID` convention (use-collection-
  // filters opens the detail panel for it) rather than a dangling `/oos-alerts/:id`.
  // annotations + signets keep the default moduleKey ('oos-alert'), so they are omitted.
  entityActions: {
    favorite: {
      getLabel: (item: OutOfSpecAlert) => item.parameter,
      getRoute: (item: OutOfSpecAlert) => `/lab/oos-alerts?selected=${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban', 'calendar'],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'detectedAt' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateOutOfSpecAlertRequest>({ parameter: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateAlert —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateAlert()),
});
