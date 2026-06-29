import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { deleteNoteImage, notesApi, searchByTag, uploadNoteImage } from './api';
import type { CreateNoteRequest, Note, UpdateNoteRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTES HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Note, CreateNoteRequest, UpdateNoteRequest>(notesApi, 'notes', {
  optimistic: true,
  events: { created: 'notes:created', updated: 'notes:updated', deleted: 'notes:deleted' },
  deleteErrorKey: 'notes.deleteError',
  toggles: ['pin'],
  moduleId: 'notes',
});

export const notesKeys = crud.keys;
export const useMyNotes = crud.useList;
export const useNoteDetail = crud.useDetail;
export const useSearchNotes = crud.useSearch;
export const useCreateNote = crud.useCreate;
export const useUpdateNote = crud.useUpdate;
export const useDeleteNote = crud.useDelete;
export const useRestoreNote = crud.useRestore;
export const useBatchDeleteNotes = crud.useBatchDelete;
// Present because 'pin' is declared in toggles above.
export const useTogglePin = crud.useTogglePin!;

/** Search by tag (custom, outside factory) — orval returns the body directly. */
export const useSearchByTag = (tag: string) =>
  useQuery({
    queryKey: [...notesKeys.all, 'tag', tag] as const,
    queryFn: () => searchByTag(tag),
    enabled: tag.length >= 2,
  });

/** Upload an image for a note */
export function useUploadNoteImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ noteId, file }: { noteId: number; file: File }) =>
      uploadNoteImage(noteId, file).then((res) => res.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: notesKeys.all }),
  });
}

/** Delete a note's image */
export function useDeleteNoteImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: number) => deleteNoteImage(noteId),
    onSuccess: () => qc.invalidateQueries({ queryKey: notesKeys.all }),
  });
}
