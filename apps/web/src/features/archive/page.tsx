import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { toast } from '@/hooks';
import { createCollectionPage } from '@/lib/create-collection-page';

import { ArchiveDetail, ArchiveEditor } from './components';
import { computeArchiveStats, getArchiveColumns } from './config';
import { useBatchDeleteArchives, useMyArchives, useSearchArchives } from './hooks';
import type { ArchiveEntry } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ARCHIVE PAGE - Hugin Lab archive module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

/** Hook returning a batch-delete handler for archive entries */
function useArchiveBatchDelete() {
  const { t } = useTranslation();
  const mutation = useBatchDeleteArchives();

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

export const ArchivePage = createCollectionPage<ArchiveEntry>({
  moduleKey: 'archive',
  iconName: 'archive',
  backTo: '/lab',
  translations: (t) => ({
    title: t('archive.title'),
    searchPlaceholder: t('archive.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('archive.emptyTitle'),
    emptyDatabase: t('archive.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyArchives,
  useSearch: useSearchArchives,
  defaultSort: { key: 'archivedAt', direction: 'desc' },
  columns: getArchiveColumns,
  computeStats: computeArchiveStats,
  renderDetail: ({ item, onClose, onEdit }) => (
    <ArchiveDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ArchiveEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'archive.newItem', createTitle: 'archive.createTitle' },
  hasEdit: false,
  useBatchDelete: useArchiveBatchDelete,
  // AgDR-LOCAL-0021 §5 (favorite-label contract): favorite is intentionally OFF
  // for archive. An ArchiveEntry is a pure meta-overlay — a snapshot wrapper over
  // another module's record (sourceModule/entityType/entityId/entitySnapshot), not
  // a first-class domain entity. It has (a) NO human label of its own: the only
  // candidate is the synthetic `${entityType} #${entityId}` (see definition.ts
  // search title), which is exactly the raw-id composition §5 forbids; and (b) NO
  // per-id detail route: the module route is the flat `lab/archive` collection
  // (definition.ts), the record is viewed via an in-page overlay panel, so a
  // `/lab/archive/${id}` deep-link would be dead. Both §5 escape conditions hold,
  // so favorite is disabled. annotations + signets are left default-on (keyed to
  // moduleKey 'archive') by omitting them.
  entityActions: {
    favorite: false,
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'calendar'],
    calendar: { dateField: 'archivedAt' },
  },
});
