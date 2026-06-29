import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea, ToggleGroup } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateExperiment } from '../hooks';
import { type ExperimentFormData, experimentFormSchema } from '../schema';
import type { Experiment, KanbanStatus } from '../types';
import { getKanbanStatusLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// EXPERIMENT EDITOR - Create an experiment
// ═══════════════════════════════════════════════════════════════════════════

const KANBAN_OPTIONS: KanbanStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

interface Props {
  onSaved: (experiment: Experiment) => void;
  onCancel: () => void;
  moduleKey: string;
  parentId: number;
}

export function ExperimentEditor({ onSaved, onCancel, moduleKey, parentId }: Readonly<Props>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ExperimentFormData>({
    moduleKey,
    schema: experimentFormSchema,
    defaults: {
      name: '',
      protocol: '',
      status: 'DRAFT',
      kanbanStatus: 'TODO',
      startDate: '',
      endDate: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const currentKanban = watch('kanbanStatus');
  const kanbanOptions = KANBAN_OPTIONS.map((v) => ({
    value: v,
    label: t(getKanbanStatusLabelKey(v)),
  }));
  const createExperiment = useCreateExperiment(parentId);
  const isPending = createExperiment.isPending;

  const onSubmit = async (data: ExperimentFormData) => {
    try {
      const payload = {
        ...data,
        startDate: data.startDate || undefined,
        endDate: data.endDate || undefined,
      };
      const result = await createExperiment.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('projects.experiment.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('projects.experiment.saveError'),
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
          label={t('projects.experiment.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('projects.experiment.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField label={t('projects.experiment.kanbanStatus')}>
          <ToggleGroup
            value={currentKanban}
            onChange={(val) => setValue('kanbanStatus', val)}
            options={kanbanOptions}
            aria-label={t('projects.experiment.kanbanStatus')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('projects.experiment.protocol')}>
          <Textarea
            {...register('protocol')}
            placeholder={t('projects.experiment.protocolPlaceholder')}
            rows={6}
          />
        </SidebarFormField>

        <SidebarFormField label={t('projects.startDate')}>
          <Input type="date" {...register('startDate')} />
        </SidebarFormField>

        <SidebarFormField label={t('projects.endDate')}>
          <Input type="date" {...register('endDate')} />
        </SidebarFormField>

        <SidebarFormField label={t('projects.experiment.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('projects.experiment.notesPlaceholder')}
            rows={3}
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
          {isPending ? t('common.loading') : t('projects.experiment.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
