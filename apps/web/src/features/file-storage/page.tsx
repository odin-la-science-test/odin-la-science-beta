import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { FileDetail, FileUpload } from './components';
import { computeFileStats, getFileColumns } from './config';
import { useMyFiles, useSearchFilesQuery, useUpdateFile } from './hooks';
import type { StoredFile, UpdateStoredFileRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// FILE STORAGE PAGE - Hugin Lab cloud file storage module
// Uses createCollectionPage with custom upload form as editor
// ═══════════════════════════════════════════════════════════════════════════

export const FileStoragePage = createCollectionPage<StoredFile>({
  moduleKey: 'file-storage',
  iconName: 'cloud',
  backTo: '/lab',
  translations: (t) => ({
    title: t('fileStorage.title'),
    searchPlaceholder: t('fileStorage.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('fileStorage.emptyTitle'),
    emptyDatabase: t('fileStorage.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyFiles,
  useSearch: useSearchFilesQuery,
  defaultSort: { key: 'name', direction: 'asc' },
  columns: getFileColumns,
  computeStats: computeFileStats,
  renderDetail: ({ item, onClose, onEdit }) => (
    <FileDetail item={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <FileUpload onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'fileStorage.newFile', createTitle: 'fileStorage.uploadTitle' },
  hasEdit: false,
  // AgDR-LOCAL-0021 §5: favourite carries a human label (file name) + deep-link.
  entityActions: {
    favorite: {
      getLabel: (item) => item.name,
      getRoute: (item) => `/lab/files/${item.id}`,
    },
  },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateStoredFileRequest>({ name: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateFile —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateFile()),
});
