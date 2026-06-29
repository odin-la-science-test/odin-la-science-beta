import {
  collectionControllerAddMember,
  collectionControllerCreate,
  collectionControllerDelete,
  collectionControllerFindAll,
  collectionControllerFindById,
  collectionControllerFork,
  collectionControllerGetOrCreateDefault,
  collectionControllerListMembers,
  collectionControllerRemoveMember,
  collectionControllerUpdate,
} from '@/api/generated/collections/collections';
import type { ApiResult } from '@/api/module-api-factory';

import type {
  AddMemberRequest,
  Collection,
  CollectionMember,
  CreateCollectionRequest,
  ForkCollectionRequest,
  UpdateCollectionRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTIONS API — backed by the orval-generated client (AgDR-0080)
//
// `{ data }`-shaped wrappers so the hooks keep their `.then((r) => r.data)`
// unwrap. `fork` takes no body server-side (rename-on-fork was never wired) —
// the optional arg is accepted for call-site compatibility but ignored.
// ═══════════════════════════════════════════════════════════════════════════

export const collectionsApi = {
  getAccessible: (moduleId: string): Promise<ApiResult<Collection[]>> =>
    collectionControllerFindAll({ moduleId }).then((r) => ({ data: r.data })),

  getById: (id: number): Promise<ApiResult<Collection>> =>
    collectionControllerFindById(id).then((data) => ({ data })),

  create: (data: CreateCollectionRequest): Promise<ApiResult<Collection>> =>
    collectionControllerCreate(data).then((d) => ({ data: d })),

  update: (id: number, data: UpdateCollectionRequest): Promise<ApiResult<Collection>> =>
    collectionControllerUpdate(id, data).then((d) => ({ data: d })),

  delete: (id: number) => collectionControllerDelete(id),

  fork: (id: number, _data?: ForkCollectionRequest): Promise<ApiResult<Collection>> =>
    collectionControllerFork(id).then((d) => ({ data: d })),

  getOrCreateDefault: (moduleId: string): Promise<ApiResult<Collection>> =>
    collectionControllerGetOrCreateDefault({ moduleId }).then((data) => ({ data })),

  listMembers: (collectionId: number): Promise<ApiResult<CollectionMember[]>> =>
    collectionControllerListMembers(collectionId).then((data) => ({ data })),

  addMember: (collectionId: number, data: AddMemberRequest) =>
    collectionControllerAddMember(collectionId, data),

  removeMember: (collectionId: number, userId: number) =>
    collectionControllerRemoveMember(collectionId, userId),
};
