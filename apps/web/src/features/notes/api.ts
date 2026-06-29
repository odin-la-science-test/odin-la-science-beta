import {
  noteControllerBatchDelete,
  noteControllerCreate,
  noteControllerDelete,
  noteControllerFindAll,
  noteControllerFindById,
  noteControllerRestore,
  noteControllerSearch,
  noteControllerSearchByTags,
  noteControllerTogglePin,
  noteControllerUpdate,
} from '@/api/generated/notes/notes';
import api from '@/api/http';
import { orvalCrudApi } from '@/api/module-api-factory';

import type { CreateNoteRequest, Note, UpdateNoteRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTES API — backed by the orval-generated client (AgDR-0080)
//
// No `batchDelete`: the backend exposes no `DELETE /notes/batch` route (the old
// hand factory POSTed to a phantom route that 404'd). `pin` is a real toggle.
// Image upload/delete stay on the fetch client: they are multipart/binary, out
// of scope for the JSON orval codegen (cf. AgDR-0052 for the axios removal).
// ═══════════════════════════════════════════════════════════════════════════

export const notesApi = orvalCrudApi<Note, CreateNoteRequest, UpdateNoteRequest>({
  getAll: () => noteControllerFindAll().then((r) => r.data),
  getById: (id) => noteControllerFindById(id),
  search: (query) => noteControllerSearch({ query }).then((r) => r.data),
  create: (data) => noteControllerCreate(data),
  update: (id, data) => noteControllerUpdate(id, data),
  delete: (id) => noteControllerDelete(id),
  restore: (id) => noteControllerRestore(id),
  batchDelete: (ids) => noteControllerBatchDelete({ ids }),
  toggles: { pin: (id) => noteControllerTogglePin(id) },
});

/** Search by tag (custom, outside the factory) */
export const searchByTag = (tag: string) =>
  noteControllerSearchByTags({ query: tag }).then((r) => r.data);

// ─── Image (multipart/binary — fetch) ───

export const uploadNoteImage = (noteId: number, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return api.post<Note>(`/notes/${noteId}/image`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const deleteNoteImage = (noteId: number) => api.delete<void>(`/notes/${noteId}/image`);
