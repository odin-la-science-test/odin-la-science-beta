import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Trash2 } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import {
  Badge,
  DetailPanelContent,
  DetailRow,
  DetailSection,
  ModuleLink,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import {
  useCancelReservation,
  useConfirmReservation,
  useDeleteReservation,
  useReservationDetail,
  useUpdateReservation,
} from '../hooks';
import type { Reservation, UpdateReservationRequest } from '../types';
import { getReservationStatusLabelKey, RESERVATION_STATUS_BADGE_VARIANT } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface ReservationFormValues {
  purpose: string;
  notes: string;
}

interface Props {
  item: Reservation;
  onClose: () => void;
  onEdit?: () => void;
}

export function ReservationDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useReservationDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteReservation();
  const updateMutation = useUpdateReservation();
  const confirmMutation = useConfirmReservation();
  const cancelMutation = useCancelReservation();

  const form = useForm<ReservationFormValues>({
    defaultValues: {
      purpose: item.purpose ?? '',
      notes: item.notes ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ReservationFormValues,
    UpdateReservationRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: {
      purpose: item.purpose ?? '',
      notes: item.notes ?? '',
    },
  });

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(item.id);
      toast({ title: t('reservation.deleted') });
      onClose();
    } catch {
      // Error toast handled by useOptimisticMutation.onError (cache rollback + toast)
    }
  };

  const handleConfirm = async () => {
    try {
      await confirmMutation.mutateAsync(item.id);
      toast({ title: t('reservation.confirmed') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('reservation.confirmError'),
        variant: 'destructive',
      });
    }
  };

  const handleCancel = async () => {
    try {
      await cancelMutation.mutateAsync(item.id);
      toast({ title: t('reservation.cancelled') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('reservation.cancelError'),
        variant: 'destructive',
      });
    }
  };

  const canConfirm = item.status === 'PENDING';
  const canCancel = item.status !== 'CANCELLED';

  return (
    <DetailPanelContent
      title={item.equipmentName ?? t('reservation.unknownEquipment')}
      badge={
        <Badge variant={RESERVATION_STATUS_BADGE_VARIANT[item.status]} size="sm">
          {t(getReservationStatusLabelKey(item.status))}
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
        {/* Equipment link */}
        <DetailSection title={t('reservation.detail.equipment')}>
          <DetailRow
            label={t('reservation.detail.equipment')}
            value={
              item.equipmentName ? (
                <ModuleLink to="/lab/equipment" entityId={item.equipmentId}>
                  {item.equipmentName}
                </ModuleLink>
              ) : (
                t('reservation.unknownEquipment')
              )
            }
          />
        </DetailSection>

        {/* Date range */}
        <DetailSection title={t('reservation.detail.dateRange')} icon={Clock}>
          <DetailRow
            label={t('reservation.detail.startDate')}
            value={formatDateTime(item.startDate)}
          />
          <DetailRow label={t('reservation.detail.endDate')} value={formatDateTime(item.endDate)} />
        </DetailSection>

        {/* Editable fields */}
        <InlineText
          label={t('reservation.detail.purpose')}
          registration={form.register('purpose')}
          onFieldBlur={() => handleFieldBlur('purpose')}
          placeholder={t('reservation.editor.purpose')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('reservation.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('reservation.editor.notes')}
          rows={4}
        />

        {/* Confirm / Cancel actions */}
        {(canConfirm || canCancel) && (
          <DetailSection title={t('reservation.detail.actions')}>
            <div className="flex gap-2">
              {canConfirm && (
                <Button
                  size="sm"
                  onClick={() => void handleConfirm()}
                  disabled={confirmMutation.isPending}
                  variant="success"
                >
                  {t('reservation.confirmAction')}
                </Button>
              )}
              {canCancel && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCancel()}
                  disabled={cancelMutation.isPending}
                  className="text-destructive hover:text-destructive"
                >
                  {t('reservation.cancelAction')}
                </Button>
              )}
            </div>
          </DetailSection>
        )}

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('reservation.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('reservation.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
