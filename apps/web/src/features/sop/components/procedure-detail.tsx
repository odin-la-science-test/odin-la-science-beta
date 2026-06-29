import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Trash2 } from 'lucide-react';

import { Badge, DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteProcedure, useProcedureDetail, useUpdateProcedure } from '../hooks';
import type { StandardProcedure, UpdateStandardProcedureRequest } from '../types';
import { getSopStatusLabelKey, SOP_STATUS_BADGE_VARIANT } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// PROCEDURE DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface FormValues {
  title: string;
  content: string;
  notes: string;
}

interface Props {
  item: StandardProcedure;
  onClose: () => void;
  onEdit?: () => void;
}

export function ProcedureDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useProcedureDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteProcedure();
  const updateMutation = useUpdateProcedure();

  const form = useForm<FormValues>({
    defaultValues: {
      title: item.title,
      content: item.content ?? '',
      notes: item.notes ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    FormValues,
    UpdateStandardProcedureRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: {
      title: item.title,
      content: item.content ?? '',
      notes: item.notes ?? '',
    },
  });

  const formatLocalDate = (dateStr: string | null) =>
    dateStr
      ? new Date(dateStr).toLocaleDateString(undefined, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : null;

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('sop.deleted') });
    onClose();
  };

  const reviewOverdue = item.reviewDate ? new Date(item.reviewDate) < new Date() : false;

  return (
    <DetailPanelContent
      title={item.title}
      subtitle={`v${item.version}`}
      badge={
        <Badge variant={SOP_STATUS_BADGE_VARIANT[item.status]} size="sm">
          {t(getSopStatusLabelKey(item.status))}
        </Badge>
      }
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleDelete()}
          disabled={deleteMutation.isPending}
          aria-label={t('common.delete')}
          className="h-7 gap-1.5 text-xs text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('sop.detail.title')}
          registration={form.register('title')}
          onFieldBlur={() => handleFieldBlur('title')}
          placeholder={t('sop.editor.title')}
          saveStatus={saveStatus}
        />

        {item.category && (
          <DetailSection title={t('sop.detail.category')}>
            <DetailRow
              label={t('sop.detail.category')}
              value={
                <Badge variant="outline" size="sm">
                  {item.category}
                </Badge>
              }
            />
          </DetailSection>
        )}

        <DetailSection title={t('sop.detail.approval')} icon={Clock}>
          {item.approvedBy && (
            <DetailRow label={t('sop.detail.approvedBy')} value={item.approvedBy} />
          )}
          {item.approvedAt && (
            <DetailRow
              label={t('sop.detail.approvedAt')}
              value={formatLocalDate(item.approvedAt)}
            />
          )}
          {item.effectiveDate && (
            <DetailRow
              label={t('sop.detail.effectiveDate')}
              value={formatLocalDate(item.effectiveDate)}
            />
          )}
          {item.reviewDate && (
            <DetailRow
              label={t('sop.detail.reviewDate')}
              value={
                <span className={reviewOverdue ? 'font-medium text-warning' : ''}>
                  {formatLocalDate(item.reviewDate)}
                  {reviewOverdue && ` (${t('sop.overdue')})`}
                </span>
              }
            />
          )}
        </DetailSection>

        {item.tags && (
          <DetailSection title={t('sop.detail.tags')}>
            <div className="flex flex-wrap gap-1">
              {item.tags.split(',').map((tag) => (
                <Badge key={tag.trim()} variant="secondary" size="sm">
                  {tag.trim()}
                </Badge>
              ))}
            </div>
          </DetailSection>
        )}

        <InlineTextarea
          label={t('sop.detail.content')}
          registration={form.register('content')}
          onFieldBlur={() => handleFieldBlur('content')}
          placeholder={t('sop.editor.content')}
          rows={6}
        />

        <InlineTextarea
          label={t('sop.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('sop.editor.notes')}
          rows={3}
        />

        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow label={t('sop.detail.createdAt')} value={formatDateTime(item.createdAt)} />
          <DetailRow label={t('sop.detail.updatedAt')} value={formatDateTime(item.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
