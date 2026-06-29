import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, Input, Textarea, ToggleGroup } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateProcedure } from '../hooks';
import { type SopFormData, sopFormSchema } from '../schema';
import type { SopStatus, StandardProcedure } from '../types';
import { getSopStatusLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// PROCEDURE EDITOR - Create a standard operating procedure
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface ProcedureEditorProps {
  onSaved: (item: StandardProcedure) => void;
  onCancel: () => void;
  moduleKey: string;
}

const STATUS_OPTIONS: SopStatus[] = ['DRAFT', 'ACTIVE', 'ARCHIVED'];

export function ProcedureEditor({ onSaved, onCancel, moduleKey }: Readonly<ProcedureEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<SopFormData>({
    moduleKey,
    schema: sopFormSchema,
    defaults: {
      title: '',
      version: '1.0',
      content: '',
      category: '',
      status: 'DRAFT',
      approvedBy: '',
      approvedAt: '',
      effectiveDate: '',
      reviewDate: '',
      tags: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const createProcedure = useCreateProcedure();
  const isPending = createProcedure.isPending;
  const currentStatus = watch('status');

  const statusOptions = STATUS_OPTIONS.map((status) => ({
    value: status,
    label: t(getSopStatusLabelKey(status)),
  }));

  const onSubmit = async (data: SopFormData) => {
    try {
      const payload = {
        title: data.title,
        version: data.version,
        content: data.content || undefined,
        category: data.category || undefined,
        status: data.status,
        approvedBy: data.approvedBy || undefined,
        approvedAt: data.approvedAt || undefined,
        effectiveDate: data.effectiveDate || undefined,
        reviewDate: data.reviewDate || undefined,
        tags: data.tags || undefined,
        notes: data.notes || undefined,
      };

      const result = await createProcedure.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('sop.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('sop.saveError'), variant: 'destructive' });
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
        {/* Title */}
        <SidebarFormField
          label={t('sop.editor.title')}
          error={errors.title?.message ? t(errors.title.message) : undefined}
        >
          <Input {...register('title')} placeholder={t('sop.editor.title')} autoFocus />
        </SidebarFormField>

        {/* Version + Category row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('sop.editor.version')}
            error={errors.version?.message ? t(errors.version.message) : undefined}
          >
            <Input {...register('version')} placeholder="1.0" />
          </SidebarFormField>
          <SidebarFormField label={t('sop.editor.category')}>
            <LabelSelect
              module="sop"
              category="CATEGORY"
              value={watch('category') || null}
              onChange={(v) => setValue('category', v)}
            />
          </SidebarFormField>
        </div>

        {/* Status */}
        <SidebarFormField label={t('sop.editor.status')}>
          <ToggleGroup
            options={statusOptions}
            value={currentStatus}
            onChange={(val) => setValue('status', val)}
            size="sm"
            aria-label={t('sop.editor.status')}
          />
        </SidebarFormField>

        {/* Content */}
        <SidebarFormField label={t('sop.editor.content')}>
          <Textarea {...register('content')} placeholder={t('sop.editor.content')} rows={6} />
        </SidebarFormField>

        {/* Approval fields */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('sop.editor.approvedBy')}>
            <Input {...register('approvedBy')} placeholder={t('sop.editor.approvedBy')} />
          </SidebarFormField>
          <SidebarFormField label={t('sop.editor.approvedAt')}>
            <Input {...register('approvedAt')} type="date" />
          </SidebarFormField>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('sop.editor.effectiveDate')}>
            <Input {...register('effectiveDate')} type="date" />
          </SidebarFormField>
          <SidebarFormField label={t('sop.editor.reviewDate')}>
            <Input {...register('reviewDate')} type="date" />
          </SidebarFormField>
        </div>

        {/* Tags */}
        <SidebarFormField label={t('sop.editor.tags')}>
          <Input {...register('tags')} placeholder={t('sop.editor.tagsPlaceholder')} />
        </SidebarFormField>

        {/* Notes */}
        <SidebarFormField label={t('sop.editor.notes')}>
          <Textarea {...register('notes')} placeholder={t('sop.editor.notes')} rows={3} />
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
          {isPending ? t('common.loading') : t('sop.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
