import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import { DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteMilestone, useUpdateMilestone } from '../hooks';
import type { Milestone, UpdateMilestoneRequest } from '../types';
import { getProjectStatusKey } from '../types';
import { ProjectDeleteButton } from './project-delete-button';

// ═══════════════════════════════════════════════════════════════════════════
// MILESTONE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface MilestoneFormValues {
  name: string;
  description: string;
}

interface Props {
  milestone: Milestone;
  onClose: () => void;
}

export function MilestoneDetailPanel({ milestone, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const projectId = milestone.projectId;
  const deleteMutation = useDeleteMilestone(projectId);
  const updateMutation = useUpdateMilestone(projectId);

  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdateMilestoneRequest }) =>
      updateMutation.mutateAsync({ milestoneId: id, data }),
  };

  const entityValues: MilestoneFormValues = {
    name: milestone.name,
    description: milestone.description ?? '',
  };

  const form = useForm<MilestoneFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    MilestoneFormValues,
    UpdateMilestoneRequest
  >({
    form,
    updateMutation: adaptedMutation,
    entityId: milestone.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(milestone.id);
    toast({ title: t('projects.milestone.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={milestone.name}
      subtitle={t(getProjectStatusKey(milestone.status))}
      actions={
        <ProjectDeleteButton
          onDelete={() => void handleDelete()}
          disabled={deleteMutation.isPending}
        />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('projects.milestone.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('projects.milestone.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('projects.milestone.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('projects.milestone.descriptionPlaceholder')}
          rows={4}
        />

        <DetailSection title={t('projects.info')} icon={Clock}>
          {milestone.dueDate && (
            <DetailRow
              label={t('projects.milestone.dueDate')}
              value={new Date(milestone.dueDate).toLocaleDateString()}
            />
          )}
          <DetailRow label={t('projects.createdAt')} value={formatDateTime(milestone.createdAt)} />
          <DetailRow label={t('projects.updatedAt')} value={formatDateTime(milestone.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
