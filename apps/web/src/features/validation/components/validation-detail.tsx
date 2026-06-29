import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Clock, XCircle } from 'lucide-react';

import {
  Badge,
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDate, formatDateTime } from '@/lib/format';

import {
  useApproveValidation,
  useDeleteValidation,
  useRejectValidation,
  useUpdateValidation,
  useValidationDetail,
} from '../hooks';
import type { QualityValidation, UpdateQualityValidationRequest } from '../types';
import { getValidationStatusLabelKey, VALIDATION_STATUS_BADGE_VARIANT } from '../types';

// ===============================================================================
// VALIDATION DETAIL PANEL - Inline editable, approve/reject workflow
// ===============================================================================

interface FormValues {
  comments: string;
}

interface Props {
  item: QualityValidation;
  onClose: () => void;
  onEdit?: () => void;
}

export function ValidationDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useValidationDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteValidation();
  const updateMutation = useUpdateValidation();
  const approveMutation = useApproveValidation();
  const rejectMutation = useRejectValidation();

  const form = useForm<FormValues>({
    defaultValues: { comments: item.comments ?? '' },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    FormValues,
    UpdateQualityValidationRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: { comments: item.comments ?? '' },
  });

  const formatLocalDate = (dateStr: string | null) => (dateStr ? formatDate(dateStr) : null);

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('validation.deleted') });
    onClose();
  };

  const handleApprove = async () => {
    await approveMutation.mutateAsync(item.id);
    toast({ title: t('validation.approved') });
  };

  const handleReject = async () => {
    await rejectMutation.mutateAsync({ id: item.id });
    toast({ title: t('validation.rejected') });
  };

  const isPending = item.status === 'PENDING';

  return (
    <DetailPanelContent
      title={`${item.sourceModule} #${item.entityId}`}
      badge={
        <Badge variant={VALIDATION_STATUS_BADGE_VARIANT[item.status]} size="sm">
          {t(getValidationStatusLabelKey(item.status))}
        </Badge>
      }
      actions={
        <div className="flex gap-1">
          {isPending && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleApprove()}
                disabled={approveMutation.isPending}
                className="h-7 gap-1.5 text-xs text-success hover:text-success"
              >
                <CheckCircle className="h-3 w-3" />
                {t('validation.approve')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleReject()}
                disabled={rejectMutation.isPending}
                className="h-7 gap-1.5 text-xs text-destructive hover:text-destructive"
              >
                <XCircle className="h-3 w-3" />
                {t('validation.reject')}
              </Button>
            </>
          )}
          <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
        </div>
      }
    >
      <div className="space-y-4">
        <DetailSection title={t('validation.detail.info')}>
          <DetailRow label={t('validation.detail.sourceModule')} value={item.sourceModule} />
          <DetailRow label={t('validation.detail.entityId')} value={`#${item.entityId}`} />
          <DetailRow label={t('validation.detail.submittedBy')} value={item.submittedBy} />
        </DetailSection>

        {(item.validatedBy ?? item.validatedAt) && (
          <DetailSection title={t('validation.detail.validationInfo')} icon={Clock}>
            {item.validatedBy && (
              <DetailRow label={t('validation.detail.validatedBy')} value={item.validatedBy} />
            )}
            {item.validatedAt && (
              <DetailRow
                label={t('validation.detail.validatedAt')}
                value={formatLocalDate(item.validatedAt)}
              />
            )}
          </DetailSection>
        )}

        <InlineTextarea
          label={t('validation.detail.comments')}
          registration={form.register('comments')}
          onFieldBlur={() => handleFieldBlur('comments')}
          placeholder={t('validation.editor.comments')}
          rows={4}
          saveStatus={saveStatus}
        />

        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('validation.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('validation.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
