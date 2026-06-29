import {
  biblioWatchControllerBatchDelete,
  biblioWatchControllerCreate,
  biblioWatchControllerDelete,
  biblioWatchControllerFindAll,
  biblioWatchControllerFindById,
  biblioWatchControllerRestore,
  biblioWatchControllerSearch,
  biblioWatchControllerUpdate,
} from '@/api/generated/biblio-watch/biblio-watch';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { CreateWatchAlertRequest, UpdateWatchAlertRequest, WatchAlert } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BIBLIO WATCH API — backed by the orval-generated client (AgDR-0080)
//
// GET /biblio-watch and /biblio-watch/search return a paginated envelope
// (PagedWatchAlertsDto = `{ data, meta, links }` JSON:API envelope per AgDR-0076).
// getAll/search unwrap `.data` so callers keep the `WatchAlert[]` shape.
// The search query param is `query` (standardised, AgDR-0201). No batchDelete route.
// ═══════════════════════════════════════════════════════════════════════════

export const watchAlertApi = orvalCrudApi<
  WatchAlert,
  CreateWatchAlertRequest,
  UpdateWatchAlertRequest
>({
  getAll: () => biblioWatchControllerFindAll().then((page) => page.data),
  getById: (id) => biblioWatchControllerFindById(id),
  search: (query) => biblioWatchControllerSearch({ query }).then((page) => page.data),
  create: (data) => biblioWatchControllerCreate(data),
  update: (id, data) => biblioWatchControllerUpdate(id, data),
  delete: (id) => biblioWatchControllerDelete(id),
  restore: (id) => biblioWatchControllerRestore(id),
  batchDelete: (ids) => biblioWatchControllerBatchDelete({ ids }),
});
