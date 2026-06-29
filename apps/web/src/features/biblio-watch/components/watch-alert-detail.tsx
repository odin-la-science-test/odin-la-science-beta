import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import {
  Badge,
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteWatchAlert, useUpdateWatchAlert, useWatchAlertDetail } from '../hooks';
import type { UpdateWatchAlertRequest, WatchAlert } from '../types';
import { getFrequencyLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// WATCH ALERT DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface WatchAlertFormValues {
  name: string;
}

interface WatchAlertDetailProps {
  alert: WatchAlert;
  onClose: () => void;
}

export function WatchAlertDetailPanel({
  alert: initialAlert,
  onClose,
}: Readonly<WatchAlertDetailProps>) {
  const { t } = useTranslation();
  const deleteMutation = useDeleteWatchAlert();
  const updateMutation = useUpdateWatchAlert();

  const { data: freshAlert } = useWatchAlertDetail(initialAlert.id);
  const alert = freshAlert ?? initialAlert;

  const entityValues: WatchAlertFormValues = { name: alert.name };
  const form = useForm<WatchAlertFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    WatchAlertFormValues,
    UpdateWatchAlertRequest
  >({
    form,
    updateMutation,
    entityId: alert.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(alert.id);
    toast({ title: t('biblioWatch.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={alert.name}
      subtitle={t(getFrequencyLabelKey(alert.frequency))}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('biblioWatch.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('biblioWatch.namePlaceholder')}
          saveStatus={saveStatus}
        />

        {alert.keywords.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t('biblioWatch.keywords')}
            </span>
            <div className="flex flex-wrap gap-1">
              {alert.keywords.map((kw) => (
                <Badge key={kw} variant="outline" size="sm">
                  {kw}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {alert.sources.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t('biblioWatch.sources')}
            </span>
            <div className="flex flex-wrap gap-1">
              {alert.sources.map((src) => (
                <Badge key={src} variant="secondary" size="sm">
                  {src}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <DetailSection title={t('biblioWatch.info')} icon={Clock}>
          {alert.lastRunAt && (
            <DetailRow label={t('biblioWatch.lastRun')} value={formatDateTime(alert.lastRunAt)} />
          )}
          <DetailRow label={t('biblioWatch.createdAt')} value={formatDateTime(alert.createdAt)} />
          <DetailRow label={t('biblioWatch.updatedAt')} value={formatDateTime(alert.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
