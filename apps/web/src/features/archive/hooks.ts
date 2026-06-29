import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { archiveApi } from './api';
import type { ArchiveEntry, CreateArchiveEntryRequest, UpdateArchiveEntryRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ARCHIVE HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<ArchiveEntry, CreateArchiveEntryRequest, UpdateArchiveEntryRequest>(
  archiveApi,
  'archive-entries',
  {
    optimistic: true,
    events: { created: 'archive:created', updated: 'archive:updated', deleted: 'archive:deleted' },
    deleteErrorKey: 'archive.deleteError',
    moduleId: 'archive',
  },
);

export const archiveKeys = crud.keys;
export const useMyArchives = crud.useList;
export const useArchiveDetail = crud.useDetail;
export const useSearchArchives = crud.useSearch;
export const useCreateArchive = crud.useCreate;
export const useUpdateArchive = crud.useUpdate;
export const useDeleteArchive = crud.useDelete;
export const useBatchDeleteArchives = crud.useBatchDelete;
