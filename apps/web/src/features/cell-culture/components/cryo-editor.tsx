import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateCryoSample } from '../hooks';
import { type CryoFormData, cryoFormSchema } from '../schema';
import type { CryoSample } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// CRYO SAMPLE EDITOR - Create a cryo sample for a cell culture
// ═══════════════════════════════════════════════════════════════════════════

interface CryoEditorProps {
  onSaved: (sample: CryoSample) => void;
  onCancel: () => void;
  moduleKey: string;
  parentId: number;
}

export function CryoEditor({ onSaved, onCancel, moduleKey, parentId }: Readonly<CryoEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<CryoFormData>({
    moduleKey,
    schema: cryoFormSchema,
    defaults: {
      frozenAt: new Date().toISOString().split('T')[0],
      cellCount: '',
      viability: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;
  const createCryo = useCreateCryoSample(parentId);
  const isPending = createCryo.isPending;

  const onSubmit = async (data: CryoFormData) => {
    try {
      const result = await createCryo.mutateAsync({
        frozenAt: data.frozenAt,
        cellCount: data.cellCount ? Number(data.cellCount) : undefined,
        viability: data.viability ? Number(data.viability) : undefined,
        notes: data.notes || undefined,
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('cellCulture.cryo.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('cellCulture.cryo.saveError'),
        variant: 'destructive',
      });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        <SidebarFormField
          label={t('cellCulture.cryo.frozenAt')}
          error={errors.frozenAt?.message ? t(errors.frozenAt.message) : undefined}
        >
          <Input type="date" {...register('frozenAt')} autoFocus />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.cryo.cellCount')}>
          <Input
            type="number"
            {...register('cellCount')}
            placeholder={t('cellCulture.cryo.cellCountPlaceholder')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.cryo.viability')}>
          <Input
            type="number"
            step="0.1"
            min="0"
            max="100"
            {...register('viability')}
            placeholder={t('cellCulture.cryo.viabilityPlaceholder')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.cryo.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('cellCulture.cryo.notesPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('cellCulture.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('cellCulture.cryo.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
