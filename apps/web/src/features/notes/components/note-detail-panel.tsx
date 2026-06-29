import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, ImageIcon } from 'lucide-react';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import {
  InlineColorPicker,
  InlineTagInput,
  InlineText,
  InlineTextarea,
} from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteNote, useNoteDetail, useUpdateNote } from '../hooks';
import type { Note, NoteColor, UpdateNoteRequest } from '../types';
import { NOTE_COLOR_DOT_CLASSES, noteColorLabel } from '../types';
import { NoteImageSection } from './note-image-section';

// ═══════════════════════════════════════════════════════════════════════════
// NOTE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface NoteFormValues {
  title: string;
  content: string;
  color: NoteColor | null;
  tags: string[];
}

interface NoteDetailPanelProps {
  note: Note;
  onClose: () => void;
  onEdit?: () => void;
}

export function NoteDetailPanel({ note: initialNote, onClose }: Readonly<NoteDetailPanelProps>) {
  const { t } = useTranslation();
  const deleteMutation = useDeleteNote();
  const updateMutation = useUpdateNote();

  const noteColors = useMemo(
    () =>
      (Object.entries(NOTE_COLOR_DOT_CLASSES) as [NoteColor, string][]).map(
        ([value, className]) => ({ value, label: noteColorLabel(value, t), className }),
      ),
    [t],
  );

  // Use React Query for fresh data (updates after undo/redo cache invalidation)
  const { data: freshNote } = useNoteDetail(initialNote.id);
  const note = freshNote ?? initialNote;

  const entityValues: NoteFormValues = {
    title: note.title,
    content: note.content ?? '',
    color: note.color ?? null,
    tags: note.tags,
  };

  const form = useForm<NoteFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveField, saveStatus } = useInlineAutoSave<
    NoteFormValues,
    UpdateNoteRequest
  >({
    form,
    updateMutation,
    entityId: note.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(note.id);
    toast({ title: t('notes.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={note.title}
      subtitle={formatDateTime(note.updatedAt)}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        {/* Editable fields */}
        <InlineText
          label={t('notes.title')}
          registration={form.register('title')}
          onFieldBlur={() => handleFieldBlur('title')}
          placeholder={t('notes.titlePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('notes.content')}
          registration={form.register('content')}
          onFieldBlur={() => handleFieldBlur('content')}
          placeholder={t('notes.contentPlaceholder')}
          rows={6}
        />

        <InlineColorPicker<NoteFormValues>
          label={t('notes.color')}
          name="color"
          control={form.control}
          colors={noteColors}
          onSave={() => saveField('color')}
        />

        <InlineTagInput<NoteFormValues>
          label={t('notes.tags')}
          name="tags"
          control={form.control}
          onFieldBlur={() => handleFieldBlur('tags')}
          placeholder={t('notes.addTag')}
        />

        {/* Image */}
        <DetailSection title={t('notes.image')} icon={ImageIcon}>
          <NoteImageSection noteId={note.id} imageUrl={note.imageUrl} />
        </DetailSection>

        {/* Read-only metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow label={t('notes.createdAt')} value={formatDateTime(note.createdAt)} />
          <DetailRow label={t('notes.updatedAt')} value={formatDateTime(note.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
