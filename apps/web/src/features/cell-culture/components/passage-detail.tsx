import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeletePassage, useUpdatePassage } from '../hooks';
import type { Passage, UpdatePassageRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// PASSAGE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface PassageFormValues {
  splitRatio: string;
  notes: string;
}

interface PassageDetailProps {
  passage: Passage;
  onClose: () => void;
}

export function PassageDetailPanel({ passage, onClose }: Readonly<PassageDetailProps>) {
  const { t } = useTranslation();
  const cultureId = passage.cultureId;
  const deleteMutation = useDeletePassage(cultureId);
  const updateMutation = useUpdatePassage(cultureId);

  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdatePassageRequest }) =>
      updateMutation.mutateAsync({ passageId: id, data }),
  };

  const entityValues: PassageFormValues = {
    splitRatio: passage.splitRatio ?? '',
    notes: passage.notes ?? '',
  };

  const form = useForm<PassageFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    PassageFormValues,
    UpdatePassageRequest
  >({
    form,
    updateMutation: adaptedMutation,
    entityId: passage.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(passage.id);
    toast({ title: t('cellCulture.passage.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={`P${passage.passageNumber}`}
      subtitle={new Date(passage.date).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('cellCulture.passage.splitRatio')}
          registration={form.register('splitRatio')}
          onFieldBlur={() => handleFieldBlur('splitRatio')}
          placeholder={t('cellCulture.passage.splitRatioPlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('cellCulture.passage.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('cellCulture.passage.notesPlaceholder')}
          rows={4}
        />

        <DetailSection title={t('cellCulture.info')} icon={Clock}>
          <DetailRow
            label={t('cellCulture.passage.performedBy')}
            value={passage.performedBy ?? '—'}
          />
          <DetailRow label={t('cellCulture.createdAt')} value={formatDateTime(passage.createdAt)} />
          <DetailRow label={t('cellCulture.updatedAt')} value={formatDateTime(passage.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
