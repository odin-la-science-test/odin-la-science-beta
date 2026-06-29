import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { SignetDetailPanel, SignetEditor } from './components';
import { getSignetCardConfig, getSignetColumns, getSignetExportColumns } from './config';
import { useMySignets, useSearchSignets, useUpdateSignet } from './hooks';
import type { Signet, UpdateSignetRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNETS PAGE - Hugin Lab signets module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const SignetsPage = createCollectionPage<Signet>({
  moduleKey: 'signet',
  iconName: 'library-big',
  backTo: '/lab',
  translations: (t) => ({
    title: t('signets.title'),
    searchPlaceholder: t('signets.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('signets.emptyTitle'),
    emptyDatabase: t('signets.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMySignets,
  useSearch: useSearchSignets,
  defaultSort: { key: 'name', direction: 'asc' },
  columns: getSignetColumns,
  exportConfig: { getColumns: getSignetExportColumns },
  cardConfig: getSignetCardConfig,
  renderDetail: ({ item, onClose, onEdit }) => (
    <SignetDetailPanel collection={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <SignetEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: {
    labelKey: 'signets.newSignet',
    createTitle: 'signets.createTitle',
    editTitle: 'signets.editTitle',
  },
  hasEdit: false,
  showCompare: false,
  collection: {
    views: ['table', 'cards'], // AgDR-LOCAL-0021
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateSignetRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateSignet —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateSignet()),
  // AgDR-LOCAL-0021 §5: favourites carry a human label + deep-link route, never a raw id.
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/signets/${item.id}`,
    },
  },
});
