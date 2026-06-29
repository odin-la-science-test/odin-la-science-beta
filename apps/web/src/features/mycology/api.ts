import {
  mycologyControllerCreate,
  mycologyControllerDelete,
  mycologyControllerFindAll,
  mycologyControllerFindById,
  mycologyControllerIdentify,
  mycologyControllerIdentifyByApiCode,
  mycologyControllerSearch,
  mycologyControllerUpdate,
} from '@/api/generated/mycology/mycology';
import { orvalCrudApi, orvalModuleApi } from '@/api/module-api-factory';

import type {
  CreateFungusRequest,
  Fungus,
  FungusProfile,
  FungusSearchParams,
  UpdateFungusRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MYCOLOGY API — backed by the orval-generated client (AgDR-0080)
//
// The module exposes BOTH a CRUD surface (list/detail/search + create/update/
// delete/batch) and the science identification endpoints. The CRUD half powers
// the collection page (new-item editor, in-view patch, bulk delete); the
// identification half is unchanged.
//
// `identify` returns FungusDto[] with `confidenceScore` set; `identifyByApiCode`
// returns a list. The list endpoint forwards the active `collectionId` (the
// !system active-collection gate is applied generically elsewhere).
// ═══════════════════════════════════════════════════════════════════════════

export const mycologyApi = orvalCrudApi<Fungus, CreateFungusRequest, UpdateFungusRequest>({
  getAll: () => mycologyControllerFindAll().then((r) => r.data),
  getById: (id) => mycologyControllerFindById(id),
  search: (query) => mycologyControllerSearch({ query }).then((r) => r.data),
  create: (data) => mycologyControllerCreate(data),
  update: (id, data) => mycologyControllerUpdate(id, data),
  delete: (id) => mycologyControllerDelete(id).then(() => undefined),
  // No `DELETE /fungi/batch` route — fan out over the single delete. Each delete
  // is backend-gated to org rows, so a system/reference row 403s safely.
  batchDelete: (ids) =>
    Promise.all(ids.map((id) => mycologyControllerDelete(id))).then(() => undefined),
});

// `orvalCrudApi`'s `getAll` takes no params; override it so the list query
// forwards the active collection id (`useList(params)` from createCrudHooks).
mycologyApi.getAll = (params) =>
  mycologyControllerFindAll(
    params?.collectionId ? { collectionId: params.collectionId as number } : undefined,
  ).then((r) => ({ data: r.data }));

// ─── Identification surface (science module) — unchanged ───
export const mycologyIdentifyApi = orvalModuleApi<Fungus, FungusSearchParams, FungusProfile>({
  getAll: () => mycologyControllerFindAll().then((r) => r.data),
  getById: (id) => mycologyControllerFindById(id),
  search: (query) => mycologyControllerSearch({ query }).then((r) => r.data),
  identifyByApiCode: (code) => mycologyControllerIdentifyByApiCode(code).then((r) => r.data),
  identifyByProfile: (profile) => mycologyControllerIdentify(profile).then((r) => r.data),
});
