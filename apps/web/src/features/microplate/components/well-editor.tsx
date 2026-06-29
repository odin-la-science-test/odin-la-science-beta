import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateWell } from '../hooks';
import { type WellFormData, wellFormSchema } from '../schema';
import type { Well } from '../types';

// ===============================================================
// WELL EDITOR - Create a well in a microplate
// ===============================================================

interface WellEditorProps {
  onSaved: (well: Well) => void;
  onCancel: () => void;
  moduleKey: string;
  parentId: number;
}

export function WellEditor({ onSaved, onCancel, moduleKey, parentId }: Readonly<WellEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<WellFormData>({
    moduleKey,
    schema: wellFormSchema,
    defaults: {
      row: '',
      column: 1,
      sampleType: '',
      sampleId: '',
      content: '',
      concentration: '',
      volume: '',
      viability: '',
      condition: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = form;
  const createWell = useCreateWell(parentId);
  const isPending = createWell.isPending;

  const onSubmit = async (data: WellFormData) => {
    try {
      const payload = {
        row: data.row,
        column: data.column,
        sampleType: data.sampleType || undefined,
        sampleId: data.sampleId || undefined,
        content: data.content || undefined,
        concentration: data.concentration === '' ? undefined : Number(data.concentration),
        volume: data.volume === '' ? undefined : Number(data.volume),
        viability: data.viability === '' ? undefined : Number(data.viability),
        condition: data.condition || undefined,
        notes: data.notes || undefined,
      };
      const result = await createWell.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('microplate.well.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('microplate.well.saveError'),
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
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('microplate.well.row')}
            error={errors.row?.message ? t(errors.row.message) : undefined}
          >
            <Input {...register('row')} placeholder="A" autoFocus />
          </SidebarFormField>

          <SidebarFormField
            label={t('microplate.well.columnLabel')}
            error={errors.column?.message ? t(errors.column.message) : undefined}
          >
            <Input
              {...register('column', { valueAsNumber: true })}
              type="number"
              min={1}
              placeholder="1"
            />
          </SidebarFormField>
        </div>

        <SidebarFormField label={t('microplate.well.sampleType')}>
          <LabelSelect
            module="microplate"
            category="SAMPLE_TYPE"
            value={watch('sampleType') || null}
            onChange={(v) => setValue('sampleType', v)}
          />
        </SidebarFormField>

        <SidebarFormField label={t('microplate.well.sampleId')}>
          <Input {...register('sampleId')} placeholder={t('microplate.well.sampleIdPlaceholder')} />
        </SidebarFormField>

        <SidebarFormField label={t('microplate.well.content')}>
          <Input {...register('content')} placeholder={t('microplate.well.contentPlaceholder')} />
        </SidebarFormField>

        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('microplate.well.concentration')}>
            <Input
              {...register('concentration')}
              type="number"
              step="0.1"
              min={0}
              placeholder="0.0"
            />
          </SidebarFormField>

          <SidebarFormField label={t('microplate.well.volume')}>
            <Input {...register('volume')} type="number" step="0.1" min={0} placeholder="0.0" />
          </SidebarFormField>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('microplate.well.viability')}>
            <Input
              {...register('viability')}
              type="number"
              step="1"
              min={0}
              max={100}
              placeholder="0–100"
            />
          </SidebarFormField>

          <SidebarFormField label={t('microplate.well.condition')}>
            <Input
              {...register('condition')}
              placeholder={t('microplate.well.conditionPlaceholder')}
            />
          </SidebarFormField>
        </div>

        <SidebarFormField label={t('microplate.well.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('microplate.well.notesPlaceholder')}
            rows={3}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('microplate.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('microplate.well.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
