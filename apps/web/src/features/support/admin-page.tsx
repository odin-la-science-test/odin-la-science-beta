import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import {
  computeAdminTicketStats,
  getAdminTicketCardConfig,
  getAdminTicketColumns,
  getAdminTicketExportColumns,
  getAdminTicketFilters,
} from './admin-config';
import { AdminTicketDetail } from './components';
import { useAdminTicketSearch, useAllTickets, useUpdateTicket } from './hooks';
import type { SupportTicket, UpdateTicketRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ADMIN SUPPORT PAGE - Dashboard for admins to manage support tickets
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const AdminSupportPage = createCollectionPage<SupportTicket>({
  moduleKey: 'admin-support',
  iconName: 'shield-check',
  backTo: '/lab',
  translations: (t) => ({
    title: t('adminSupport.title'),
    searchPlaceholder: t('adminSupport.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('adminSupport.emptyTitle'),
    emptyDatabase: t('adminSupport.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useAllTickets,
  useSearch: useAdminTicketSearch,
  defaultSort: { key: 'createdAt', direction: 'desc' },
  filters: getAdminTicketFilters,
  columns: getAdminTicketColumns,
  computeStats: computeAdminTicketStats,
  exportConfig: { getColumns: getAdminTicketExportColumns },
  cardConfig: getAdminTicketCardConfig,
  renderDetail: ({ item, onClose }) => <AdminTicketDetail ticket={item} onClose={onClose} />,
  showCompare: false,
  // AgDR-LOCAL-0021 §5 — favourite carries a human label (ticket subject) + deep-link route.
  entityActions: {
    favorite: {
      getLabel: (item: SupportTicket) => item.subject,
      getRoute: (item: SupportTicket) => `/lab/support/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards', 'kanban'],
    kanban: { statusField: 'status' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateTicketRequest>({ subject: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateTicket —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateTicket()),
});
