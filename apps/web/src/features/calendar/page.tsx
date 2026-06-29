import { useCallback } from 'react';

import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { logger } from '@/lib/logger';
import { defineEditable } from '@/lib/module-registry/types';

import { CalendarEventEditor } from './components';
import { getEventCardConfig, getEventColumns } from './config';
import {
  useCreateEvent,
  useDeleteEvent,
  useMyEvents,
  useSearchEvents,
  useUpdateEvent,
} from './hooks';
import type { CalendarEventFormData } from './schema';
import type { CalendarEvent, UpdateCalendarEventRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR PAGE — a collection module (AgDR-LOCAL-0021). Events render in the
// shared `calendar` view (default) + `table`. Create via the New action; edit
// by selecting an event (the shared detail panel hosts the editor). There is no
// bespoke view — the former react-big-calendar surface is retired, so the
// calendar goes through the same view system as every other data module.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Adapter wiring the existing CalendarEventEditor to the collection layout's
 * detail/editor slots: it owns the create/update/delete mutations and reports
 * completion via `onSaved`/`onCancel`. Returns content only — the collection
 * layout provides the surrounding panel chrome (asPanel).
 */
function CalendarEventForm({
  event,
  onSaved,
  onCancel,
}: {
  readonly event?: CalendarEvent;
  readonly onSaved: (event: CalendarEvent) => void;
  readonly onCancel: () => void;
}) {
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const handleSubmit = useCallback(
    (data: CalendarEventFormData) => {
      const payload = {
        ...data,
        startAt: new Date(data.startAt).toISOString(),
        endAt: data.endAt ? new Date(data.endAt).toISOString() : undefined,
      };
      if (event) {
        updateEvent.mutate(
          { id: event.id, data: payload },
          {
            onSuccess: (saved) => onSaved(saved),
            onError: (e) => logger.error('calendar update error', e),
          },
        );
      } else {
        createEvent.mutate(payload, {
          onSuccess: (saved) => onSaved(saved),
          onError: (e) => logger.error('calendar create error', e),
        });
      }
    },
    [event, createEvent, updateEvent, onSaved],
  );

  const handleDelete = event
    ? () =>
        deleteEvent.mutate(event.id, {
          onSuccess: onCancel,
          onError: (e) => logger.error('calendar delete error', e),
        })
    : undefined;

  const loading = createEvent.isPending || updateEvent.isPending || deleteEvent.isPending;

  return (
    <CalendarEventEditor
      open
      onClose={onCancel}
      onSubmit={handleSubmit}
      onDelete={handleDelete}
      event={event}
      loading={loading}
      asPanel
    />
  );
}

export const CalendarPage = createCollectionPage<CalendarEvent>({
  moduleKey: 'calendar',
  iconName: 'calendar-days',
  backTo: '/lab',
  translations: (t) => ({
    title: t('calendar.title'),
    searchPlaceholder: t('calendar.searchPlaceholder'),
    loading: t('calendar.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('calendar.emptyTitle'),
    emptyDatabase: t('calendar.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyEvents,
  useSearch: useSearchEvents,
  defaultSort: { key: 'startAt', direction: 'asc' },
  columns: getEventColumns,
  cardConfig: getEventCardConfig,
  collection: {
    views: ['calendar', 'table', 'cards'],
    calendar: { dateField: 'startAt' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateCalendarEventRequest>({ title: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateEvent —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateEvent()),
  renderDetail: ({ item, onClose }) => (
    <CalendarEventForm event={item} onSaved={onClose} onCancel={onClose} />
  ),
  renderEditor: ({ onSaved, onCancel }) => (
    <CalendarEventForm onSaved={onSaved} onCancel={onCancel} />
  ),
  newItemConfig: { labelKey: 'calendar.createTitle', createTitle: 'calendar.createTitle' },
});

export default CalendarPage;
