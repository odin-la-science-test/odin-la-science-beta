import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
  LabelSelect,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { isRecord } from '@/lib/utils';

import { useDeleteWell, useUpdateWell } from '../hooks';
import type { UpdateWellRequest, Well } from '../types';
import { WellContentsSection, WellResultsSection } from './well-children';

// ===============================================================
// WELL DETAIL PANEL - Inline editable, auto-save on blur
// All meaningful fields are editable directly from the grid view
// ===============================================================

interface WellFormValues {
  content: string;
  sampleId: string;
  notes: string;
  condition: string;
  concentration: string;
  volume: string;
  viability: string;
}

interface WellDetailProps {
  well: Well;
  onClose: () => void;
}

export function WellDetailPanel({ well, onClose }: Readonly<WellDetailProps>) {
  const { t } = useTranslation();
  const deleteMutation = useDeleteWell(well.plateId);
  const updateMutation = useUpdateWell(well.plateId);

  // Convert string form values to numbers before sending — useInlineAutoSave
  // passes raw form values (strings from <input type="number">) cast as TUpdate.
  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdateWellRequest }) => {
      const raw: unknown = data;
      const cleaned: UpdateWellRequest = { ...data };
      if (isRecord(raw)) {
        for (const field of ['concentration', 'volume', 'viability'] as const) {
          const value = raw[field];
          if (typeof value === 'string') {
            const parsed = Number.parseFloat(value);
            cleaned[field] = value === '' || Number.isNaN(parsed) ? undefined : parsed;
          }
        }
      }
      return updateMutation.mutateAsync({ wellId: id, data: cleaned });
    },
  };

  const entityValues: WellFormValues = {
    content: well.content ?? '',
    sampleId: well.sampleId ?? '',
    notes: well.notes ?? '',
    condition: well.condition ?? '',
    concentration: well.concentration == null ? '' : String(well.concentration),
    volume: well.volume == null ? '' : String(well.volume),
    viability: well.viability == null ? '' : String(well.viability),
  };

  const form = useForm<WellFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<WellFormValues, UpdateWellRequest>({
    form,
    updateMutation: adaptedMutation,
    entityId: well.id,
    entityValues,
  });

  const handleSampleTypeChange = async (value: string | null) => {
    try {
      await updateMutation.mutateAsync({
        wellId: well.id,
        data: { sampleType: value ?? undefined },
      });
    } catch {
      toast({ title: t('microplate.well.saveError'), variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(well.id);
    toast({ title: t('microplate.well.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={`${well.row}${well.column}`}
      subtitle={well.sampleType ?? undefined}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-1">
        {/* sampleType */}
        <div className="py-1.5">
          <p className="mb-1 text-sm text-muted-foreground">{t('microplate.well.sampleType')}</p>
          <LabelSelect
            module="microplate"
            category="SAMPLE_TYPE"
            value={well.sampleType ?? null}
            onChange={(v) => void handleSampleTypeChange(v)}
          />
        </div>

        <InlineText
          label={t('microplate.well.sampleId')}
          registration={form.register('sampleId')}
          onFieldBlur={() => handleFieldBlur('sampleId')}
          placeholder={t('microplate.well.sampleIdPlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('microplate.well.content')}
          registration={form.register('content')}
          onFieldBlur={() => handleFieldBlur('content')}
          placeholder={t('microplate.well.contentPlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('microplate.well.condition')}
          registration={form.register('condition')}
          onFieldBlur={() => handleFieldBlur('condition')}
          placeholder={t('microplate.well.conditionPlaceholder')}
          saveStatus={saveStatus}
        />

        <div className="grid grid-cols-2 gap-2">
          <InlineText
            label={t('microplate.well.concentration')}
            registration={form.register('concentration')}
            onFieldBlur={() => handleFieldBlur('concentration')}
            placeholder="0.0"
            type="number"
            saveStatus={saveStatus}
          />
          <InlineText
            label={`${t('microplate.well.volume')} (µL)`}
            registration={form.register('volume')}
            onFieldBlur={() => handleFieldBlur('volume')}
            placeholder="0.0"
            type="number"
            saveStatus={saveStatus}
          />
        </div>

        <InlineText
          label={`${t('microplate.well.viability')} (0–100%)`}
          registration={form.register('viability')}
          onFieldBlur={() => handleFieldBlur('viability')}
          placeholder="0–100"
          type="number"
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('microplate.well.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('microplate.well.notesPlaceholder')}
          rows={3}
        />

        <WellContentsSection well={well} />

        <WellResultsSection well={well} />

        <DetailSection title={t('microplate.info')}>
          <DetailRow label={t('microplate.well.row')} value={well.row} />
          <DetailRow label={t('microplate.well.columnLabel')} value={String(well.column)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
