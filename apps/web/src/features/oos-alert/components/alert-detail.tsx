import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Clock, Search, Trash2 } from 'lucide-react';

import { Badge, DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDate, formatDateTime } from '@/lib/format';

import {
  useAlertDetail,
  useDeleteAlert,
  useInvestigateAlert,
  useResolveAlert,
  useUpdateAlert,
} from '../hooks';
import type { OutOfSpecAlert, UpdateOutOfSpecAlertRequest } from '../types';
import { getOosStatusLabelKey, OOS_STATUS_BADGE_VARIANT } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ALERT DETAIL PANEL - Inline editable with investigate/resolve actions
// ═══════════════════════════════════════════════════════════════════════════

interface FormValues {
  investigationNotes: string;
}

interface Props {
  item: OutOfSpecAlert;
  onClose: () => void;
  onEdit?: () => void;
}

export function AlertDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useAlertDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteAlert();
  const updateMutation = useUpdateAlert();
  const investigateMutation = useInvestigateAlert();
  const resolveMutation = useResolveAlert();
  const [actionNotes, setActionNotes] = useState('');

  const form = useForm<FormValues>({
    defaultValues: { investigationNotes: item.investigationNotes ?? '' },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    FormValues,
    UpdateOutOfSpecAlertRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: { investigationNotes: item.investigationNotes ?? '' },
  });

  const formatLocalDate = (dateStr: string | null) => (dateStr ? formatDate(dateStr) : null);

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('oosAlert.deleted') });
    onClose();
  };

  const handleInvestigate = async () => {
    await investigateMutation.mutateAsync({ id: item.id, notes: actionNotes });
    toast({ title: t('oosAlert.investigated') });
    setActionNotes('');
  };

  const handleResolve = async () => {
    await resolveMutation.mutateAsync({ id: item.id, notes: actionNotes || undefined });
    toast({ title: t('oosAlert.resolved') });
    setActionNotes('');
  };

  const isOutOfRange =
    (item.expectedMin != null && item.actualValue < item.expectedMin) ||
    (item.expectedMax != null && item.actualValue > item.expectedMax);

  return (
    <DetailPanelContent
      title={item.parameter}
      subtitle={item.sourceModule}
      badge={
        <Badge variant={OOS_STATUS_BADGE_VARIANT[item.status]} size="sm">
          {t(getOosStatusLabelKey(item.status))}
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
        {/* Measurement details */}
        <DetailSection title={t('oosAlert.detail.measurement')}>
          <DetailRow
            label={t('oosAlert.detail.actualValue')}
            value={
              <span className={isOutOfRange ? 'font-medium text-destructive' : ''}>
                {item.actualValue}
              </span>
            }
          />
          {item.expectedMin != null && (
            <DetailRow label={t('oosAlert.detail.expectedMin')} value={item.expectedMin} />
          )}
          {item.expectedMax != null && (
            <DetailRow label={t('oosAlert.detail.expectedMax')} value={item.expectedMax} />
          )}
        </DetailSection>

        {/* Source */}
        <DetailSection title={t('oosAlert.detail.source')}>
          <DetailRow
            label={t('oosAlert.detail.sourceModule')}
            value={
              <Badge variant="outline" size="sm">
                {item.sourceModule}
              </Badge>
            }
          />
          <DetailRow label={t('oosAlert.detail.entityId')} value={`#${item.entityId}`} />
          <DetailRow
            label={t('oosAlert.detail.detectedAt')}
            value={formatLocalDate(item.detectedAt)}
          />
        </DetailSection>

        {/* Resolution */}
        {item.resolvedBy && (
          <DetailSection title={t('oosAlert.detail.resolution')}>
            <DetailRow label={t('oosAlert.detail.resolvedBy')} value={item.resolvedBy} />
            {item.resolvedAt && (
              <DetailRow
                label={t('oosAlert.detail.resolvedAt')}
                value={formatLocalDate(item.resolvedAt)}
              />
            )}
          </DetailSection>
        )}

        {/* Investigation notes (inline editable) */}
        <InlineTextarea
          label={t('oosAlert.detail.investigationNotes')}
          registration={form.register('investigationNotes')}
          onFieldBlur={() => handleFieldBlur('investigationNotes')}
          placeholder={t('oosAlert.editor.investigationNotes')}
          rows={3}
          saveStatus={saveStatus}
        />

        {/* Actions: investigate / resolve */}
        {item.status !== 'RESOLVED' && (
          <DetailSection title={t('oosAlert.detail.actions')}>
            <Textarea
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              placeholder={t('oosAlert.detail.actionNotesPlaceholder')}
              rows={2}
              className="mb-2"
            />
            <div className="flex gap-2">
              {item.status === 'OPEN' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleInvestigate()}
                  disabled={investigateMutation.isPending}
                  className="gap-1.5"
                >
                  <Search className="h-3 w-3" />
                  {t('oosAlert.actions.investigate')}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleResolve()}
                disabled={resolveMutation.isPending}
                className="gap-1.5 text-emerald-600 hover:text-emerald-600"
              >
                <CheckCircle className="h-3 w-3" />
                {t('oosAlert.actions.resolve')}
              </Button>
            </div>
          </DetailSection>
        )}

        {/* Timestamps */}
        <DetailSection title={t('oosAlert.detail.info')} icon={Clock}>
          <DetailRow
            label={t('oosAlert.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('oosAlert.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
