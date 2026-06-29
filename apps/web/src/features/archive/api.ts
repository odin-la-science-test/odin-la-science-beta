import {
  archiveControllerBatchDelete,
  archiveControllerCreate,
  archiveControllerDelete,
  archiveControllerFindAll,
  archiveControllerFindById,
  archiveControllerRestore,
  archiveControllerSearch,
  archiveControllerUpdate,
} from '@/api/generated/archives/archives';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { ArchiveEntry, CreateArchiveEntryRequest, UpdateArchiveEntryRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ARCHIVE API — backed by the orval-generated client (AgDR-0080)
//
// Delete is now soft (AgDR-0197 / LOCAL-0032 §4.2: archive is the recoverable
// trash), so `restore` backs the undo/redo command resolver. batchDelete maps to
// `DELETE /archives/batch?ids=<csv>` — the comma-separated query param the
// backend (`@Query('ids')`) reads.
// ═══════════════════════════════════════════════════════════════════════════

export const archiveApi = orvalCrudApi<
  ArchiveEntry,
  CreateArchiveEntryRequest,
  UpdateArchiveEntryRequest
>({
  getAll: () => archiveControllerFindAll().then((r) => r.data),
  getById: (id) => archiveControllerFindById(id),
  search: (query) => archiveControllerSearch({ query }).then((r) => r.data),
  create: (data) => archiveControllerCreate(data),
  update: (id, data) => archiveControllerUpdate(id, data),
  delete: (id) => archiveControllerDelete(id),
  restore: (id) => archiveControllerRestore(id),
  batchDelete: (ids) => archiveControllerBatchDelete({ ids: ids.join(',') }),
});
