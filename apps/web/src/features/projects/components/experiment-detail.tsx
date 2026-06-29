import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import { DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteExperiment, useUpdateExperiment } from '../hooks';
import type { Experiment, UpdateExperimentRequest } from '../types';
import { getProjectStatusKey } from '../types';
import { ProjectDeleteButton } from './project-delete-button';

// ═══════════════════════════════════════════════════════════════════════════
// EXPERIMENT DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface ExperimentFormValues {
  name: string;
  protocol: string;
  notes: string;
}

interface Props {
  experiment: Experiment;
  onClose: () => void;
}

export function ExperimentDetailPanel({ experiment, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const projectId = experiment.projectId;
  const deleteMutation = useDeleteExperiment(projectId);
  const updateMutation = useUpdateExperiment(projectId);

  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdateExperimentRequest }) =>
      updateMutation.mutateAsync({ experimentId: id, data }),
  };

  const entityValues: ExperimentFormValues = {
    name: experiment.name,
    protocol: experiment.protocol ?? '',
    notes: experiment.notes ?? '',
  };

  const form = useForm<ExperimentFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ExperimentFormValues,
    UpdateExperimentRequest
  >({
    form,
    updateMutation: adaptedMutation,
    entityId: experiment.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(experiment.id);
    toast({ title: t('projects.experiment.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={experiment.name}
      subtitle={t(getProjectStatusKey(experiment.status))}
      actions={
        <ProjectDeleteButton
          onDelete={() => void handleDelete()}
          disabled={deleteMutation.isPending}
        />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('projects.experiment.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('projects.experiment.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('projects.experiment.protocol')}
          registration={form.register('protocol')}
          onFieldBlur={() => handleFieldBlur('protocol')}
          placeholder={t('projects.experiment.protocolPlaceholder')}
          rows={6}
        />

        <InlineTextarea
          label={t('projects.experiment.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('projects.experiment.notesPlaceholder')}
          rows={4}
        />

        <DetailSection title={t('projects.info')} icon={Clock}>
          {experiment.assigneeName && (
            <DetailRow label={t('projects.experiment.assignee')} value={experiment.assigneeName} />
          )}
          {experiment.startDate && (
            <DetailRow
              label={t('projects.startDate')}
              value={new Date(experiment.startDate).toLocaleDateString()}
            />
          )}
          {experiment.endDate && (
            <DetailRow
              label={t('projects.endDate')}
              value={new Date(experiment.endDate).toLocaleDateString()}
            />
          )}
          <DetailRow label={t('projects.createdAt')} value={formatDateTime(experiment.createdAt)} />
          <DetailRow label={t('projects.updatedAt')} value={formatDateTime(experiment.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
