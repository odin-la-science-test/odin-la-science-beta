import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
  ModuleLink,
} from '@/components/modules/shared';
import { InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteCryoSample, useUpdateCryoSample } from '../hooks';
import type { CryoSample, UpdateCryoSampleRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// CRYO SAMPLE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface CryoFormValues {
  notes: string;
}

interface CryoDetailProps {
  sample: CryoSample;
  onClose: () => void;
}

export function CryoDetailPanel({ sample, onClose }: Readonly<CryoDetailProps>) {
  const { t } = useTranslation();
  const cultureId = sample.cultureId;
  const deleteMutation = useDeleteCryoSample(cultureId);
  const updateMutation = useUpdateCryoSample(cultureId);

  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdateCryoSampleRequest }) =>
      updateMutation.mutateAsync({ sampleId: id, data }),
  };

  const entityValues: CryoFormValues = {
    notes: sample.notes ?? '',
  };

  const form = useForm<CryoFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur } = useInlineAutoSave<CryoFormValues, UpdateCryoSampleRequest>({
    form,
    updateMutation: adaptedMutation,
    entityId: sample.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(sample.id);
    toast({ title: t('cellCulture.cryo.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={new Date(sample.frozenAt).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })}
      subtitle={sample.cultureName}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineTextarea
          label={t('cellCulture.cryo.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('cellCulture.cryo.notesPlaceholder')}
          rows={4}
        />

        <DetailSection title={t('cellCulture.cryo.details')} icon={Clock}>
          <DetailRow
            label={t('cellCulture.cryo.cellCount')}
            value={sample.cellCount ? sample.cellCount.toLocaleString() : '—'}
          />
          <DetailRow
            label={t('cellCulture.cryo.viability')}
            value={sample.viability != null ? `${sample.viability}%` : '—'}
          />
          <DetailRow label={t('cellCulture.cryo.frozenBy')} value={sample.frozenBy ?? '—'} />
          <DetailRow
            label={t('cellCulture.cryo.storageLocation')}
            value={
              sample.storageLocationId ? (
                <ModuleLink to="/lab/storage" entityId={sample.storageLocationId}>
                  {sample.storageLocationName ?? t('cellCulture.cryo.viewLocation')}
                </ModuleLink>
              ) : (
                '—'
              )
            }
          />
          <DetailRow label={t('cellCulture.createdAt')} value={formatDateTime(sample.createdAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
