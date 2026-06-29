import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared/sidebar-form-components';
import { Button, Input } from '@/components/ui';
import { useDraftForm } from '@/hooks/use-draft-form';
import { toast } from '@/hooks/use-toast';

import { useCreateViralStrain } from '../hooks';
import { type ViralStrainFormData, viralStrainFormSchema } from '../schema';
import type { ViralStrain } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// VIRAL STRAIN EDITOR — Create a viral strain (org contribution, #629)
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface ViralStrainEditorProps {
  onSaved: (viralStrain: ViralStrain) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function ViralStrainEditor({
  onSaved,
  onCancel,
  moduleKey,
}: Readonly<ViralStrainEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ViralStrainFormData>({
    moduleKey,
    schema: viralStrainFormSchema,
    defaults: {
      externalId: '',
      name: '',
      taxonId: '',
      vector: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createViralStrain = useCreateViralStrain();
  const isPending = createViralStrain.isPending;

  const onSubmit = async (data: ViralStrainFormData) => {
    try {
      const payload = {
        externalId: data.externalId.trim(),
        name: data.name.trim(),
        taxonId: Number(data.taxonId.trim()),
        vector: data.vector || undefined,
      };

      const result = await createViralStrain.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('virology.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('virology.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Name */}
        <SidebarFormField
          label={t('virology.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input {...register('name')} placeholder={t('virology.namePlaceholder')} autoFocus />
        </SidebarFormField>

        {/* External id */}
        <SidebarFormField
          label={t('virology.externalId')}
          error={errors.externalId?.message ? t(errors.externalId.message) : undefined}
        >
          <Input {...register('externalId')} placeholder={t('virology.externalIdPlaceholder')} />
        </SidebarFormField>

        {/* Taxon id + Vector row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('virology.taxonId')}
            error={errors.taxonId?.message ? t(errors.taxonId.message) : undefined}
          >
            <Input
              {...register('taxonId')}
              type="number"
              placeholder={t('virology.taxonIdPlaceholder')}
            />
          </SidebarFormField>
          <SidebarFormField label={t('virology.vector')}>
            <Input {...register('vector')} placeholder={t('virology.vectorPlaceholder')} />
          </SidebarFormField>
        </div>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('virology.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('virology.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
