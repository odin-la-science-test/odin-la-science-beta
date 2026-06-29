import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Clock, FlaskConical, Snowflake } from 'lucide-react';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useCultureDetail, useDeleteCulture, useUpdateCulture } from '../hooks';
import type { CellCulture, UpdateCellCultureRequest } from '../types';
import { getCultureStatusLabel } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// CULTURE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface CultureFormValues {
  name: string;
  notes: string;
}

interface CultureDetailProps {
  culture: CellCulture;
  onClose: () => void;
}

export function CultureDetailPanel({
  culture: initialCulture,
  onClose,
}: Readonly<CultureDetailProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deleteMutation = useDeleteCulture();
  const updateMutation = useUpdateCulture();

  const { data: freshCulture } = useCultureDetail(initialCulture.id);
  const culture = freshCulture ?? initialCulture;

  const entityValues: CultureFormValues = {
    name: culture.name,
    notes: culture.notes ?? '',
  };

  const form = useForm<CultureFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    CultureFormValues,
    UpdateCellCultureRequest
  >({
    form,
    updateMutation,
    entityId: culture.id,
    entityValues,
  });

  const cultureSubtitle = `${getCultureStatusLabel(culture.status, t)} — P${culture.passageNumber}`;

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(culture.id);
    toast({ title: t('cellCulture.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={culture.name}
      subtitle={cultureSubtitle}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('cellCulture.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('cellCulture.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('cellCulture.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('cellCulture.notesPlaceholder')}
          rows={4}
        />

        {/* Info fields */}
        <DetailSection title={t('cellCulture.details')} icon={FlaskConical}>
          <DetailRow label={t('cellCulture.species')} value={culture.species ?? '—'} />
          <DetailRow label={t('cellCulture.strain')} value={culture.strain ?? '—'} />
          <DetailRow label={t('cellCulture.origin')} value={culture.origin ?? '—'} />
          <DetailRow label={t('cellCulture.passageNumber')} value={`P${culture.passageNumber}`} />
        </DetailSection>

        {/* Navigate to passages */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/cell-culture/${culture.id}/passages`)}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          {t('cellCulture.viewPassages')} ({culture.passageCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Navigate to cryo samples */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/cell-culture/${culture.id}/cryo`)}
        >
          <Snowflake className="h-3.5 w-3.5" />
          {t('cellCulture.viewCryo')} ({culture.cryoSampleCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Read-only metadata */}
        <DetailSection title={t('cellCulture.info')} icon={Clock}>
          <DetailRow label={t('cellCulture.createdAt')} value={formatDateTime(culture.createdAt)} />
          <DetailRow label={t('cellCulture.updatedAt')} value={formatDateTime(culture.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
