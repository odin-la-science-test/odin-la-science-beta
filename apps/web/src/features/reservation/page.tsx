import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { ReservationDtoStatus } from '@/api/generated/schemas';
import { toast } from '@/hooks';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { ReservationDetail, ReservationEditor } from './components';
import { computeReservationStats, getReservationColumns, useReservationFilters } from './config';
import {
  useBatchDeleteReservations,
  useMyReservations,
  useSearchReservations,
  useUpdateReservation,
} from './hooks';
import type { Reservation, UpdateReservationRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION PAGE - Hugin Lab reservation module
// ═══════════════════════════════════════════════════════════════════════════

function useReservationsBatchDelete() {
  const { t } = useTranslation();
  const mutation = useBatchDeleteReservations();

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

export const ReservationPage = createCollectionPage<Reservation>({
  moduleKey: 'reservation',
  iconName: 'calendar-check',
  backTo: '/lab',
  translations: (t) => ({
    title: t('reservation.title'),
    searchPlaceholder: t('reservation.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('reservation.emptyTitle'),
    emptyDatabase: t('reservation.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyReservations,
  useSearch: useSearchReservations,
  defaultSort: { key: 'startDate', direction: 'desc' },
  useFilters: useReservationFilters,
  columns: getReservationColumns,
  computeStats: computeReservationStats,
  renderDetail: ({ item, onClose, onEdit }) => (
    <ReservationDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ReservationEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'reservation.newReservation', createTitle: 'reservation.createTitle' },
  hasEdit: false,
  useBatchDelete: useReservationsBatchDelete,
  // AgDR-LOCAL-0021 §5 — favourite carries the reservation's human label, never a
  // raw numeric id. `equipmentName` is the canonical display field (table column,
  // detail-panel title, definition.ts search-result title); it is nullable in the
  // contract, so we mirror the search title's `#<id>` fallback. Detail route base
  // is /lab/reservation (definition.ts resultRoute / module route path).
  entityActions: {
    favorite: {
      getLabel: (item: Reservation) => item.equipmentName ?? `#${item.id}`,
      getRoute: (item: Reservation) => `/lab/reservation/${item.id}`,
    },
  },
  collection: {
    views: ['table', 'calendar', 'timeline', 'kanban'],
    calendar: { dateField: 'startDate' },
    timeline: { startField: 'startDate', endField: 'endDate' },
    kanban: { statusField: 'status', statuses: Object.values(ReservationDtoStatus) },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    // `purpose` is the module's free-text scalar column (UpdateReservationDto,
    // @maxLength 500); `equipmentName` is a relation-derived label, not writable.
    // `defineEditable<UpdateReservationRequest>` binds the key to the PATCH contract
    // (§3a): a non-PATCH-able field would be a compile error, not a silent no-op.
    editable: { fields: defineEditable<UpdateReservationRequest>({ purpose: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateReservation —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateReservation()),
});
