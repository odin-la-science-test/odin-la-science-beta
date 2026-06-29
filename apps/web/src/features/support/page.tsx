import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { TicketForm, UserTicketDetail } from './components';
import { useMyTickets, useMyTicketSearch, useUpdateTicket } from './hooks';
import type { SupportTicket, UpdateTicketRequest } from './types';
import {
  computeUserTicketStats,
  getUserTicketCardConfig,
  getUserTicketColumns,
  getUserTicketExportColumns,
  getUserTicketFilters,
} from './user-config';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPORT PAGE - User-facing support ticket module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const SupportPage = createCollectionPage<SupportTicket>({
  moduleKey: 'support',
  iconName: 'life-buoy',
  backTo: '/lab',
  translations: (t) => ({
    title: t('support.title'),
    searchPlaceholder: t('support.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('support.emptyTitle'),
    emptyDatabase: t('support.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyTickets,
  useSearch: useMyTicketSearch,
  defaultSort: { key: 'createdAt', direction: 'desc' },
  filters: getUserTicketFilters,
  columns: getUserTicketColumns,
  computeStats: computeUserTicketStats,
  exportConfig: { getColumns: getUserTicketExportColumns },
  cardConfig: getUserTicketCardConfig,
  renderDetail: ({ item, onClose }) => <UserTicketDetail ticket={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <TicketForm onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'support.newTicket', createTitle: 'support.createTitle' },
  showCompare: false,
  showExport: false,
  // AgDR-LOCAL-0021 §5 — favourite carries a human label (ticket subject) + deep-link route.
  entityActions: {
    favorite: {
      getLabel: (item) => item.subject,
      getRoute: (item) => `/lab/support/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards', 'kanban'],
    kanban: { statusField: 'status' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateTicketRequest>({ subject: true }) },
  },
  // The unified in-view patch channel (backed by useUpdateTicket — a single-field
  // PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateTicket()),
});
