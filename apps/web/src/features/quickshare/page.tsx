import { createCollectionPage } from '@/lib/create-collection-page';

import { CreateShareForm, ShareDetailPanel } from './components';
import {
  computeShareStats,
  getShareCardConfig,
  getShareColumns,
  getShareExportColumns,
} from './config';
import { useMyShares, useSearchShares } from './hooks';
import type { SharedItem } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// QUICKSHARE PAGE - Hugin Lab instant sharing module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const QuickSharePage = createCollectionPage<SharedItem>({
  moduleKey: 'quickshare',
  iconName: 'share-2',
  backTo: '/lab',
  translations: (t) => ({
    title: t('quickshare.title'),
    searchPlaceholder: t('quickshare.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('quickshare.emptyTitle'),
    emptyDatabase: t('quickshare.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyShares,
  useSearch: useSearchShares,
  defaultSort: { key: 'createdAt', direction: 'desc' },
  columns: getShareColumns,
  computeStats: computeShareStats,
  exportConfig: { getColumns: getShareExportColumns },
  cardConfig: getShareCardConfig,
  renderDetail: ({ item, onClose }) => <ShareDetailPanel item={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <CreateShareForm onCreated={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'quickshare.newShare', createTitle: 'quickshare.createTitle' },
  showCompare: false,
  showExport: false,
  // AgDR-LOCAL-0021 §5: favourite carries a human label + deep-link route.
  // Label = the user-set share title, falling back to the public shareCode
  // (the human-facing identifier the user distributes), never the numeric id.
  // Route = the public share-view page `/s/:code` (the only per-item route this
  // module exposes; the in-app detail is a panel, not a route).
  entityActions: {
    favorite: {
      getLabel: (item) => item.title ?? `Share ${item.shareCode}`,
      getRoute: (item) => `/s/${item.shareCode}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards', 'calendar'], calendar: { dateField: 'expiresAt' } },
});
