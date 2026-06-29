import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { NoteDetailPanel, NoteEditor, NotePinAction } from './components';
import {
  computeNoteStats,
  getNoteCardConfig,
  getNoteColumns,
  getNoteExportColumns,
  getNoteFilters,
} from './config';
import { useBatchDeleteNotes, useMyNotes, useSearchNotes, useUpdateNote } from './hooks';
import type { Note, UpdateNoteRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTES PAGE - Hugin Lab notebook module
// Uses createCollectionPage for consistent UI with other modules
// ═══════════════════════════════════════════════════════════════════════════

export const NotesPage = createCollectionPage<Note>({
  moduleKey: 'note',
  iconName: 'notebook-pen',
  backTo: '/lab',
  translations: (t) => ({
    title: t('notes.title'),
    searchPlaceholder: t('notes.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('notes.emptyTitle'),
    emptyDatabase: t('notes.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyNotes,
  useSearch: useSearchNotes,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  filters: getNoteFilters,
  columns: getNoteColumns,
  computeStats: computeNoteStats,
  exportConfig: { getColumns: getNoteExportColumns },
  cardConfig: getNoteCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    editable: { fields: defineEditable<UpdateNoteRequest>({ title: true }) },
  },
  useFieldPatch: () => buildFieldPatch(useUpdateNote()),
  renderDetail: ({ item, onClose, onEdit }) => (
    <NoteDetailPanel note={item} onClose={onClose} onEdit={onEdit} />
  ),
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <NoteEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'notes.newNote', createTitle: 'notes.createTitle' },
  hasEdit: false,
  showCompare: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteNotes),
  // AgDR-LOCAL-0021 §5 — notes own their favourite UI via NotePinAction
  // (renderFavoriteAction). That custom action supersedes the default favourite
  // path (collection-content disables the built-in favourite when a
  // renderFavoriteAction is present), so the resolver-based `favorite` is off.
  entityActions: {
    favorite: false,
    renderFavoriteAction: ({ entityId }) => <NotePinAction entityId={entityId} />,
  },
});
