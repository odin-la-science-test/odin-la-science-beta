import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { WatchAlertDetailPanel, WatchAlertEditor } from './components';
import { computeWatchAlertStats, getWatchAlertCardConfig, getWatchAlertColumns } from './config';
import {
  useBatchDeleteWatchAlerts,
  useMyWatchAlerts,
  useSearchWatchAlerts,
  useUpdateWatchAlert,
} from './hooks';
import type { UpdateWatchAlertRequest, WatchAlert } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BIBLIO WATCH PAGE - Bibliographic watch alerts module
// ═══════════════════════════════════════════════════════════════════════════

export const BiblioWatchPage = createCollectionPage<WatchAlert>({
  moduleKey: 'biblio-watch',
  iconName: 'book-open',
  backTo: '/lab',
  translations: (t) => ({
    title: t('biblioWatch.title'),
    searchPlaceholder: t('biblioWatch.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('biblioWatch.emptyTitle'),
    emptyDatabase: t('biblioWatch.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyWatchAlerts,
  useSearch: useSearchWatchAlerts,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  columns: getWatchAlertColumns,
  cardConfig: getWatchAlertCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateWatchAlertRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateWatchAlert —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateWatchAlert()),
  computeStats: computeWatchAlertStats,
  renderDetail: ({ item, onClose }) => <WatchAlertDetailPanel alert={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <WatchAlertEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'biblioWatch.newAlert', createTitle: 'biblioWatch.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteWatchAlerts),
  // AgDR-LOCAL-0021 §5: favourite carries a human label + deep-link route.
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/biblio-watch/${item.id}`,
    },
  },
});
