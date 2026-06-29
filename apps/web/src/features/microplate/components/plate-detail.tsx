import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Clock, Grid3X3 } from 'lucide-react';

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

import { useDeletePlate, usePlateDetail, useUpdatePlate } from '../hooks';
import type { MicroPlate, UpdateMicroPlateRequest } from '../types';

// ===============================================================
// PLATE DETAIL PANEL - Inline editable, auto-save on blur
// ===============================================================

interface PlateFormValues {
  name: string;
  description: string;
}

interface PlateDetailProps {
  plate: MicroPlate;
  onClose: () => void;
}

export function PlateDetailPanel({ plate: initialPlate, onClose }: Readonly<PlateDetailProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deleteMutation = useDeletePlate();
  const updateMutation = useUpdatePlate();

  const { data: freshPlate } = usePlateDetail(initialPlate.id);
  const plate = freshPlate ?? initialPlate;

  const entityValues: PlateFormValues = {
    name: plate.name,
    description: plate.description ?? '',
  };

  const form = useForm<PlateFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    PlateFormValues,
    UpdateMicroPlateRequest
  >({
    form,
    updateMutation,
    entityId: plate.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(plate.id);
    toast({ title: t('microplate.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={plate.name}
      subtitle={`${plate.format} ${t('microplate.wells')}`}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('microplate.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('microplate.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('microplate.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('microplate.descriptionPlaceholder')}
          rows={4}
        />

        {/* Navigate to wells */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/microplate/${plate.id}`)}
        >
          <Grid3X3 className="h-3.5 w-3.5" />
          {t('microplate.viewWells')} ({plate.wellCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Read-only metadata */}
        <DetailSection title={t('microplate.info')} icon={Clock}>
          <DetailRow label={t('microplate.createdAt')} value={formatDateTime(plate.createdAt)} />
          <DetailRow label={t('microplate.updatedAt')} value={formatDateTime(plate.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
