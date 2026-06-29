import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreatePassage } from '../hooks';
import { type PassageFormData, passageFormSchema } from '../schema';
import type { Passage } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// PASSAGE EDITOR - Create a passage for a cell culture
// ═══════════════════════════════════════════════════════════════════════════

interface PassageEditorProps {
  onSaved: (passage: Passage) => void;
  onCancel: () => void;
  moduleKey: string;
  parentId: number;
}

export function PassageEditor({
  onSaved,
  onCancel,
  moduleKey,
  parentId,
}: Readonly<PassageEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<PassageFormData>({
    moduleKey,
    schema: passageFormSchema,
    defaults: { date: new Date().toISOString().split('T')[0], splitRatio: '', notes: '' },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;
  const createPassage = useCreatePassage(parentId);
  const isPending = createPassage.isPending;

  const onSubmit = async (data: PassageFormData) => {
    try {
      const result = await createPassage.mutateAsync({
        date: data.date,
        splitRatio: data.splitRatio || undefined,
        notes: data.notes || undefined,
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('cellCulture.passage.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('cellCulture.passage.saveError'),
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
          label={t('cellCulture.passage.date')}
          error={errors.date?.message ? t(errors.date.message) : undefined}
        >
          <Input type="date" {...register('date')} autoFocus />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.passage.splitRatio')}>
          <Input
            {...register('splitRatio')}
            placeholder={t('cellCulture.passage.splitRatioPlaceholder')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.passage.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('cellCulture.passage.notesPlaceholder')}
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
          {isPending ? t('common.loading') : t('cellCulture.passage.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
