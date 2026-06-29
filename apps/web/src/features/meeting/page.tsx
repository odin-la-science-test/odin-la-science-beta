import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { MeetingDetail, MeetingEditor } from './components';
import { getMeetingColumns, useMeetingFilters } from './config';
import {
  useBatchDeleteMeetings,
  useMyMeetings,
  useSearchMeetings,
  useUpdateMeeting,
} from './hooks';
import type { Meeting, UpdateMeetingRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MEETING PAGE - Hugin Lab meeting module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const MeetingPage = createCollectionPage<Meeting>({
  moduleKey: 'meeting',
  iconName: 'users',
  backTo: '/lab',
  translations: (t) => ({
    title: t('meeting.title'),
    searchPlaceholder: t('meeting.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('meeting.emptyTitle'),
    emptyDatabase: t('meeting.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyMeetings,
  useSearch: useSearchMeetings,
  defaultSort: { key: 'date', direction: 'desc' },
  useFilters: useMeetingFilters,
  columns: getMeetingColumns,
  renderDetail: ({ item, onClose, onEdit }) => (
    <MeetingDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <MeetingEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'meeting.newItem', createTitle: 'meeting.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteMeetings),
  // AgDR-LOCAL-0021 §5 — favourite carries the meeting title, never a raw
  // numeric id. Detail route base is /lab/meeting (definition.ts resultRoute).
  // annotations + signets stay default-on to moduleKey ('meeting').
  entityActions: {
    favorite: {
      getLabel: (item: Meeting) => item.title,
      getRoute: (item: Meeting) => `/lab/meeting/${item.id}`,
    },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateMeeting —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateMeeting()),
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'kanban', 'calendar'],
    kanban: { statusField: 'status' },
    calendar: { dateField: 'date' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateMeetingRequest>({ title: true }) },
  },
});
