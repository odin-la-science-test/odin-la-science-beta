import {
  virologyControllerCreate,
  virologyControllerDelete,
  virologyControllerFindAll,
  virologyControllerFindById,
  virologyControllerSearch,
  virologyControllerUpdate,
} from '@/api/generated/virology/virology';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { CreateViralStrainRequest, UpdateViralStrainRequest, ViralStrain } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// VIROLOGY API — backed by the orval-generated client (AgDR-0080)
//
// Org-contributed catalog (#629): a ViralStrain is now editable within the
// active (non-system) collection — the !system gate is enforced generically
// elsewhere, this layer only wires the HTTP surface. The orval fns return the
// body directly (the mutator unwraps `res.data`); `orvalCrudApi` re-wraps them
// into the `{ data }` shape `createCrudHooks` consumes. `update` targets the PUT
// route (`virologyControllerUpdate`) — the in-cell single-field patch reuses it
// via buildFieldPatch. `getAll` forwards the active `collectionId` so the list
// scopes to the selected collection (override after construction — the orval
// adapter's getAll drops params). `batchDelete` is a client-side fan-out over
// the single DELETE route (the contract exposes no `DELETE /viral-strains/batch`);
// each delete is backend-gated to org rows, so a system/reference row 403s safely.
// ═══════════════════════════════════════════════════════════════════════════

export const virologyApi = orvalCrudApi<
  ViralStrain,
  CreateViralStrainRequest,
  UpdateViralStrainRequest
>({
  getAll: () => virologyControllerFindAll().then((r) => r.data),
  getById: (id) => virologyControllerFindById(id),
  search: (query) => virologyControllerSearch({ query }).then((r) => r.data),
  create: (data) => virologyControllerCreate(data),
  update: (id, data) => virologyControllerUpdate(id, data),
  delete: (id) => virologyControllerDelete(id),
  batchDelete: (ids) =>
    Promise.all(ids.map((id) => virologyControllerDelete(id))).then(() => undefined),
});

// The orval adapter's getAll drops params; override it so the catalog list
// forwards the active-collection filter (collectionId) to the contract.
virologyApi.getAll = (params) =>
  virologyControllerFindAll(
    params?.collectionId ? { collectionId: params.collectionId as number } : undefined,
  ).then((r) => ({ data: r.data }));
