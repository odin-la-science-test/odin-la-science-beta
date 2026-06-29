import {
  annotationControllerCreate,
  annotationControllerDelete,
  annotationControllerFindAll,
  annotationControllerFindByEntity,
  annotationControllerFindById,
  annotationControllerRestore,
  annotationControllerSearch,
  annotationControllerUpdate,
} from '@/api/generated/annotations/annotations';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { Annotation, CreateAnnotationRequest, UpdateAnnotationRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATIONS API — backed by the orval-generated client (AgDR-0080)
//
// URLs and request/response types come from the truthful contract. The orval
// fns return the body directly (the mutator unwraps `res.data`); `orvalCrudApi`
// re-wraps them into the `{ data }` shape `createCrudHooks` consumes.
// No `batchDelete`: the backend exposes no `DELETE /annotations/batch` route.
// ═══════════════════════════════════════════════════════════════════════════

export const annotationsApi = orvalCrudApi<
  Annotation,
  CreateAnnotationRequest,
  UpdateAnnotationRequest
>({
  getAll: () => annotationControllerFindAll().then((r) => r.data),
  getById: (id) => annotationControllerFindById(id),
  search: (query) => annotationControllerSearch({ query }).then((r) => r.data),
  create: (data) => annotationControllerCreate(data),
  update: (id, data) => annotationControllerUpdate(id, data),
  delete: (id) => annotationControllerDelete(id),
  restore: (id) => annotationControllerRestore(id),
});

/**
 * Annotations for a specific entity (custom, outside the factory). `entityType` is
 * the AgDR-LOCAL-0008 morph-map slug — an open `string` in the contract (Zalando
 * Rule 112 / AgDR-0076, evolving vocabulary); the backend validates it against the
 * shared allow-list (`ParseEntityTypePipe`). No cast needed — the generated param
 * is `string`.
 */
export const getByEntity = (entityType: string, entityId: number) =>
  annotationControllerFindByEntity(entityType, entityId).then((r) => ({
    data: r.data,
  }));
