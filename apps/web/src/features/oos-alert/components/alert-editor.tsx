import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateAlert } from '../hooks';
import { type OosAlertFormData, oosAlertFormSchema } from '../schema';
import type { OutOfSpecAlert } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ALERT EDITOR - Create an out-of-spec alert
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface AlertEditorProps {
  onSaved: (item: OutOfSpecAlert) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function AlertEditor({ onSaved, onCancel, moduleKey }: Readonly<AlertEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<OosAlertFormData>({
    moduleKey,
    schema: oosAlertFormSchema,
    defaults: {
      sourceModule: '',
      entityId: 0,
      parameter: '',
      expectedMin: undefined,
      expectedMax: undefined,
      actualValue: 0,
      detectedAt: new Date().toISOString().split('T')[0],
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createAlert = useCreateAlert();
  const isPending = createAlert.isPending;

  const onSubmit = async (data: OosAlertFormData) => {
    try {
      const payload = {
        sourceModule: data.sourceModule,
        entityId: data.entityId,
        parameter: data.parameter,
        expectedMin: data.expectedMin,
        expectedMax: data.expectedMax,
        actualValue: data.actualValue,
        detectedAt: data.detectedAt,
      };

      const result = await createAlert.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('oosAlert.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('oosAlert.saveError'), variant: 'destructive' });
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
        {/* Source module + Entity ID */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('oosAlert.editor.sourceModule')}
            error={errors.sourceModule?.message ? t(errors.sourceModule.message) : undefined}
          >
            <Input
              {...register('sourceModule')}
              placeholder={t('oosAlert.editor.sourceModule')}
              autoFocus
            />
          </SidebarFormField>
          <SidebarFormField
            label={t('oosAlert.editor.entityId')}
            error={errors.entityId?.message ? t(errors.entityId.message) : undefined}
          >
            <Input
              {...register('entityId', { valueAsNumber: true })}
              type="number"
              placeholder="ID"
            />
          </SidebarFormField>
        </div>

        {/* Parameter */}
        <SidebarFormField
          label={t('oosAlert.editor.parameter')}
          error={errors.parameter?.message ? t(errors.parameter.message) : undefined}
        >
          <Input {...register('parameter')} placeholder={t('oosAlert.editor.parameter')} />
        </SidebarFormField>

        {/* Expected range */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('oosAlert.editor.expectedMin')}>
            <Input {...register('expectedMin', { valueAsNumber: true })} type="number" step="any" />
          </SidebarFormField>
          <SidebarFormField label={t('oosAlert.editor.expectedMax')}>
            <Input {...register('expectedMax', { valueAsNumber: true })} type="number" step="any" />
          </SidebarFormField>
        </div>

        {/* Actual value */}
        <SidebarFormField
          label={t('oosAlert.editor.actualValue')}
          error={errors.actualValue?.message ? t(errors.actualValue.message) : undefined}
        >
          <Input {...register('actualValue', { valueAsNumber: true })} type="number" step="any" />
        </SidebarFormField>

        {/* Detected at */}
        <SidebarFormField
          label={t('oosAlert.editor.detectedAt')}
          error={errors.detectedAt?.message ? t(errors.detectedAt.message) : undefined}
        >
          <Input {...register('detectedAt')} type="date" />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('oosAlert.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
