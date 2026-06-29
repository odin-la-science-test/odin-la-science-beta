import {
  contactControllerBatchDelete,
  contactControllerCreate,
  contactControllerDelete,
  contactControllerFindAll,
  contactControllerFindById,
  contactControllerRestore,
  contactControllerSearch,
  contactControllerToggleFavorite,
  contactControllerUpdate,
} from '@/api/generated/contacts/contacts';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { Contact, CreateContactRequest, UpdateContactRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONTACTS API — backed by the orval-generated client (AgDR-0080)
//
// URLs and request/response types come from the truthful contract. The orval
// fns return the body directly (the mutator unwraps `res.data`); `orvalCrudApi`
// re-wraps them into the `{ data }` shape `createCrudHooks` consumes.
// No `batchDelete`: the backend exposes no `DELETE /contacts/batch` route.
// ═══════════════════════════════════════════════════════════════════════════

export const contactsApi = orvalCrudApi<Contact, CreateContactRequest, UpdateContactRequest>({
  getAll: () => contactControllerFindAll().then((r) => r.data),
  getById: (id) => contactControllerFindById(id),
  search: (query) => contactControllerSearch({ query }).then((r) => r.data),
  create: (data) => contactControllerCreate(data),
  update: (id, data) => contactControllerUpdate(id, data),
  delete: (id) => contactControllerDelete(id),
  restore: (id) => contactControllerRestore(id),
  batchDelete: (ids) => contactControllerBatchDelete({ ids }),
  toggles: { favorite: (id) => contactControllerToggleFavorite(id) },
});
