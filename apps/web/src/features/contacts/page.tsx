import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { ContactDetailPanel, ContactEditor, ContactFavoriteAction } from './components';
import {
  computeContactStats,
  getContactCardConfig,
  getContactColumns,
  getContactExportColumns,
  getContactFilters,
} from './config';
import {
  useBatchDeleteContacts,
  useMyContacts,
  useSearchContacts,
  useUpdateContact,
} from './hooks';
import type { Contact, UpdateContactRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONTACTS PAGE - Hugin Lab contacts module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const ContactsPage = createCollectionPage<Contact>({
  moduleKey: 'contact',
  iconName: 'contact-round',
  backTo: '/lab',
  translations: (t) => ({
    title: t('contacts.title'),
    searchPlaceholder: t('contacts.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('contacts.emptyTitle'),
    emptyDatabase: t('contacts.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyContacts,
  useSearch: useSearchContacts,
  defaultSort: { key: 'firstName', direction: 'asc' },
  filters: getContactFilters,
  columns: getContactColumns,
  computeStats: computeContactStats,
  exportConfig: { getColumns: getContactExportColumns },
  cardConfig: getContactCardConfig,
  // AgDR-LOCAL-0021 pilot: the declared collection capability drives per-(user,
  // collection) view persistence via the registry-based dispatch.
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateContactRequest>({ firstName: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateContact —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateContact()),
  renderDetail: ({ item, onClose, onEdit }) => (
    <ContactDetailPanel contact={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ContactEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'contacts.newContact', createTitle: 'contacts.createTitle' },
  hasEdit: false,
  showCompare: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteContacts),
  // AgDR-LOCAL-0021 §5 — favourite carries the contact's human name (or email
  // fallback), never a raw numeric id; mirrors the detail panel's title logic.
  // Detail route base is /lab/contacts (definition.ts resultRoute).
  entityActions: {
    favorite: {
      getLabel: (item) =>
        ([item.firstName, item.lastName].filter(Boolean).join(' ') || item.email) ?? '—',
      getRoute: (item) => `/lab/contacts/${item.id}`,
    },
    renderFavoriteAction: ({ entityId }) => <ContactFavoriteAction entityId={entityId} />,
  },
});
