import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, StickyNote } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineSelect, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

import { useAnnotationDetail, useDeleteAnnotation, useUpdateAnnotation } from '../hooks';
import type { Annotation, AnnotationColor, UpdateAnnotationRequest } from '../types';
import {
  ANNOTATION_COLORS,
  getAnnotationColorDotClass,
  getAnnotationColorLabelKey,
} from '../types';
// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATION DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface AnnotationFormValues {
  content: string;
  color: AnnotationColor;
}

interface AnnotationDetailPanelProps {
  readonly annotation: Annotation;
  readonly onClose: () => void;
  readonly onEdit?: () => void;
}

export function AnnotationDetailPanel({
  annotation: initialAnnotation,
  onClose,
}: AnnotationDetailPanelProps) {
  // Get fresh data from React Query cache (refreshes after undo/redo invalidation)
  const { data: freshAnnotation } = useAnnotationDetail(initialAnnotation.id);
  const annotation = freshAnnotation ?? initialAnnotation;

  const { t } = useTranslation();
  const deleteMutation = useDeleteAnnotation();
  const updateMutation = useUpdateAnnotation();
  const form = useForm<AnnotationFormValues>({
    defaultValues: {
      content: annotation.content,
      color: annotation.color,
    },
  });

  const { handleFieldBlur, saveField, saveStatus } = useInlineAutoSave<
    AnnotationFormValues,
    UpdateAnnotationRequest
  >({
    form,
    updateMutation,
    entityId: annotation.id,
    entityValues: {
      content: annotation.content,
      color: annotation.color,
    },
  });

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(annotation.id);
      toast({ title: t('annotations.deleted') });
      onClose();
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('annotations.deleteError'),
        variant: 'destructive',
      });
    }
  };

  const contentPreview =
    annotation.content.length > 40 ? `${annotation.content.slice(0, 40)}...` : annotation.content;

  return (
    <DetailPanelContent
      title={contentPreview}
      subtitle={`${annotation.entityType} #${annotation.entityId}`}
      badge={
        <div className="flex items-center gap-1.5">
          <span
            className={cn('h-2.5 w-2.5 rounded-full', getAnnotationColorDotClass(annotation.color))}
          />
          <span className="text-xs text-muted-foreground">
            {t(getAnnotationColorLabelKey(annotation.color))}
          </span>
        </div>
      }
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        {/* Editable fields */}
        <InlineTextarea
          label={t('annotations.content')}
          registration={form.register('content')}
          onFieldBlur={() => handleFieldBlur('content')}
          placeholder={t('annotations.contentPlaceholder')}
          rows={6}
          saveStatus={saveStatus}
        />

        <InlineSelect<AnnotationFormValues>
          label={t('annotations.color.label')}
          name="color"
          control={form.control}
          options={ANNOTATION_COLORS.map((color) => ({
            value: color,
            label: t(getAnnotationColorLabelKey(color)),
          }))}
          onSave={() => saveField('color')}
          saveStatus={saveStatus}
        />

        {/* Read-only fields */}
        <DetailSection title={t('annotations.entityType')} icon={StickyNote}>
          <DetailRow label={t('annotations.entityType')} value={annotation.entityType} />
          <DetailRow label={t('annotations.entityId')} value={String(annotation.entityId)} />
        </DetailSection>

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow label={t('contacts.createdAt')} value={formatDateTime(annotation.createdAt)} />
          <DetailRow label={t('contacts.updatedAt')} value={formatDateTime(annotation.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
