import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateMilestone } from '../hooks';
import { type MilestoneFormData, milestoneFormSchema } from '../schema';
import type { Milestone } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MILESTONE EDITOR - Create a milestone
// ═══════════════════════════════════════════════════════════════════════════

interface Props {
  onSaved: (milestone: Milestone) => void;
  onCancel: () => void;
  moduleKey: string;
  parentId: number;
}

export function MilestoneEditor({ onSaved, onCancel, moduleKey, parentId }: Readonly<Props>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<MilestoneFormData>({
    moduleKey,
    schema: milestoneFormSchema,
    defaults: { name: '', dueDate: '', status: 'DRAFT', description: '' },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;
  const createMilestone = useCreateMilestone(parentId);
  const isPending = createMilestone.isPending;

  const onSubmit = async (data: MilestoneFormData) => {
    try {
      const payload = {
        ...data,
        dueDate: data.dueDate || undefined,
      };
      const result = await createMilestone.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('projects.milestone.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('projects.milestone.saveError'),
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
          label={t('projects.milestone.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('projects.milestone.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField label={t('projects.milestone.dueDate')}>
          <Input type="date" {...register('dueDate')} />
        </SidebarFormField>

        <SidebarFormField label={t('projects.milestone.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('projects.milestone.descriptionPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('projects.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('projects.milestone.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
