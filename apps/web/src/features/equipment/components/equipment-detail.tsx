import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import {
  Badge,
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
  ModuleLink,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDate, formatDateTime } from '@/lib/format';

import { useDeleteEquipment, useEquipmentDetail, useUpdateEquipment } from '../hooks';
import type { Equipment, UpdateEquipmentRequest } from '../types';
import {
  EQUIPMENT_STATUS_BADGE_VARIANT,
  getEquipmentStatusLabelKey,
  isMaintenanceOverdue,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface EquipmentFormValues {
  name: string;
  notes: string;
}

interface Props {
  item: Equipment;
  onClose: () => void;
  onEdit?: () => void;
}

export function EquipmentDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useEquipmentDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteEquipment();
  const updateMutation = useUpdateEquipment();

  const entityValues: EquipmentFormValues = {
    name: item.name,
    notes: item.notes ?? '',
  };

  const form = useForm<EquipmentFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    EquipmentFormValues,
    UpdateEquipmentRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('equipment.deleted') });
    onClose();
  };

  const isOverdue = isMaintenanceOverdue(item.nextMaintenanceDate);

  return (
    <DetailPanelContent
      title={item.name}
      subtitle={item.brand ?? undefined}
      badge={
        <Badge variant={EQUIPMENT_STATUS_BADGE_VARIANT[item.status]} size="sm">
          {t(getEquipmentStatusLabelKey(item.status))}
        </Badge>
      }
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        {/* Editable name */}
        <InlineText
          label={t('equipment.detail.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('equipment.editor.name')}
          saveStatus={saveStatus}
        />

        {/* Equipment info section */}
        <DetailSection title={t('equipment.detail.info')} icon={Clock}>
          {item.type && <DetailRow label={t('equipment.detail.type')} value={item.type} />}
          {item.brand && <DetailRow label={t('equipment.detail.brand')} value={item.brand} />}
          {item.model && <DetailRow label={t('equipment.detail.model')} value={item.model} />}
          {item.serialNumber && (
            <DetailRow label={t('equipment.detail.serialNumber')} value={item.serialNumber} />
          )}
        </DetailSection>

        {/* Maintenance */}
        {item.nextMaintenanceDate && (
          <DetailSection title={t('equipment.detail.maintenance')}>
            <DetailRow
              label={t('equipment.detail.nextMaintenanceDate')}
              value={
                <span className={isOverdue ? 'font-medium text-destructive' : ''}>
                  {formatDate(item.nextMaintenanceDate)}
                  {isOverdue && ` (${t('equipment.overdue')})`}
                </span>
              }
            />
          </DetailSection>
        )}

        {/* Location */}
        {item.fullPathNames && (
          <DetailSection title={t('equipment.detail.location')}>
            <DetailRow
              label={t('equipment.detail.location')}
              value={
                <ModuleLink to="/lab/storage" entityId={item.locationId ?? undefined}>
                  {item.fullPathNames}
                </ModuleLink>
              }
            />
          </DetailSection>
        )}

        {/* Notes */}
        <InlineTextarea
          label={t('equipment.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('equipment.editor.notes')}
          rows={4}
        />

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('equipment.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('equipment.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
