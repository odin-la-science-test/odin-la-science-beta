import {
  bacteriologyControllerCreate,
  bacteriologyControllerDelete,
  bacteriologyControllerFindAll,
  bacteriologyControllerFindById,
  bacteriologyControllerIdentify,
  bacteriologyControllerIdentifyByApiCode,
  bacteriologyControllerSearch,
  bacteriologyControllerUpdate,
} from '@/api/generated/bacteriology/bacteriology';
import type { CrudModuleApi } from '@/api/module-api-factory';
import { orvalCrudApi, orvalModuleApi } from '@/api/module-api-factory';

import type {
  Bacterium,
  BacteriumSearchParams,
  BiochemicalProfile,
  CreateBacteriumRequest,
  UpdateBacteriumRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BACTERIOLOGY API — backed by the orval-generated client (AgDR-0080)
//
// Two surfaces over the same generated client:
//  • `bacteriologyCrudApi` (CrudModuleApi) backs the list/detail/search + CRUD
//    hooks. `getAll` forwards the active-collection filter (collectionId) so the
//    catalog list scopes to the selected collection; the !system gate itself is
//    handled generically elsewhere.
//  • `bacteriologyApi` (ModuleApi) keeps the identify endpoints intact for the
//    identification tools — `identify` returns BacteriumDto[] with
//    `confidenceScore` set; `identifyByApiCode` returns a list (a code can match
//    several). The list endpoint takes no query params beyond collectionId.
// ═══════════════════════════════════════════════════════════════════════════

export const bacteriologyCrudApi: CrudModuleApi<
  Bacterium,
  CreateBacteriumRequest,
  UpdateBacteriumRequest
> = {
  ...orvalCrudApi<Bacterium, CreateBacteriumRequest, UpdateBacteriumRequest>({
    getAll: () => bacteriologyControllerFindAll().then((r) => r.data),
    getById: (id) => bacteriologyControllerFindById(id),
    search: (query) => bacteriologyControllerSearch({ query }).then((r) => r.data),
    create: (data) => bacteriologyControllerCreate(data),
    update: (id, data) => bacteriologyControllerUpdate(id, data),
    delete: (id) => bacteriologyControllerDelete(id).then(() => undefined),
    // No `DELETE /bacteria/batch` route — fan out over the single delete.
    // Each delete is backend-gated to org rows, so a system/reference row 403s safely.
    batchDelete: (ids) =>
      Promise.all(ids.map((id) => bacteriologyControllerDelete(id))).then(() => undefined),
  }),
  // The orval adapter's getAll drops params; override it so the catalog list
  // forwards the active-collection filter (collectionId) to the contract.
  getAll: (params) =>
    bacteriologyControllerFindAll(
      params?.collectionId ? { collectionId: params.collectionId as number } : undefined,
    ).then((r) => ({ data: r.data })),
};

export const bacteriologyApi = orvalModuleApi<Bacterium, BacteriumSearchParams, BiochemicalProfile>(
  {
    getAll: () => bacteriologyControllerFindAll().then((r) => r.data),
    getById: (id) => bacteriologyControllerFindById(id),
    search: (query) => bacteriologyControllerSearch({ query }).then((r) => r.data),
    identifyByApiCode: (code) => bacteriologyControllerIdentifyByApiCode(code).then((r) => r.data),
    identifyByProfile: (profile) => bacteriologyControllerIdentify(profile).then((r) => r.data),
  },
);
