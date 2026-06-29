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
import { formatDateTime } from '@/lib/format';

import { useDeleteItem, useItemDetail, useUpdateItem } from '../hooks';
import type { InventoryItem, UpdateInventoryItemRequest } from '../types';
import {
  getInventoryTypeLabelKey,
  getInventoryUnitLabelKey,
  INVENTORY_TYPE_BADGE_VARIANT,
  isExpired,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ITEM DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface ItemFormValues {
  name: string;
  supplier: string;
  lotNumber: string;
  notes: string;
}

interface Props {
  item: InventoryItem;
  onClose: () => void;
  onEdit?: () => void;
}

export function ItemDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useItemDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteItem();
  const updateMutation = useUpdateItem();

  const itemValues: ItemFormValues = {
    name: item.name,
    supplier: item.supplier ?? '',
    lotNumber: item.lotNumber ?? '',
    notes: item.notes ?? '',
  };

  const form = useForm<ItemFormValues>({ defaultValues: itemValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ItemFormValues,
    UpdateInventoryItemRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: itemValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('inventory.deleted') });
    onClose();
  };

  const lowStock = item.lowStock;
  const expired = isExpired(item.expirationDate);
  const unitLabel = item.unit ? t(getInventoryUnitLabelKey(item.unit)) : '';
  const unitSuffix = unitLabel ? ` ${unitLabel}` : '';
  const quantityDisplay = `${item.quantity}${unitSuffix}`;
  const typeVariant = INVENTORY_TYPE_BADGE_VARIANT[item.type] ?? 'outline';

  return (
    <DetailPanelContent
      title={item.name}
      subtitle={item.supplier ?? undefined}
      badge={
        <Badge variant={typeVariant} size="sm">
          {t(getInventoryTypeLabelKey(item.type))}
        </Badge>
      }
      actions={
        <DeleteButton
          onClick={() => void handleDelete()}
          disabled={deleteMutation.isPending}
          confirmTitle={t('inventory.deleteTitle')}
          confirmDescription={t('inventory.deleteDesc', { name: item.name })}
        />
      }
    >
      <div className="space-y-4">
        {/* Editable fields */}
        <InlineText
          label={t('inventory.detail.title')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('inventory.editor.name')}
          saveStatus={saveStatus}
        />

        {/* Read-only type + quantity section */}
        <DetailSection title={t('inventory.detail.quantity')} icon={Clock}>
          <DetailRow
            label={t('inventory.detail.quantity')}
            value={
              <span className={lowStock ? 'font-medium text-warning' : ''}>
                {quantityDisplay}
                {lowStock && ` (${t('inventory.lowStock')})`}
              </span>
            }
          />
          {item.minQuantity != null && (
            <DetailRow label={t('inventory.detail.minQuantity')} value={String(item.minQuantity)} />
          )}
        </DetailSection>

        <InlineText
          label={t('inventory.detail.supplier')}
          registration={form.register('supplier')}
          onFieldBlur={() => handleFieldBlur('supplier')}
          placeholder={t('inventory.editor.supplier')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('inventory.detail.lotNumber')}
          registration={form.register('lotNumber')}
          onFieldBlur={() => handleFieldBlur('lotNumber')}
          placeholder={t('inventory.editor.lotNumber')}
          saveStatus={saveStatus}
        />

        {/* Expiration */}
        {item.expirationDate && (
          <DetailSection title={t('inventory.detail.expirationDate')}>
            <DetailRow
              label={t('inventory.detail.expirationDate')}
              value={
                <span className={expired ? 'font-medium text-destructive' : ''}>
                  {new Date(item.expirationDate).toLocaleDateString(undefined, {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                  {expired && ` (${t('inventory.expired')})`}
                </span>
              }
            />
          </DetailSection>
        )}

        {/* Storage location */}
        {item.fullPath && (
          <DetailSection title={t('inventory.detail.location')}>
            <DetailRow
              label={t('inventory.detail.location')}
              value={
                <ModuleLink to="/lab/storage" entityId={item.storageLocationId ?? undefined}>
                  {item.fullPath}
                </ModuleLink>
              }
            />
          </DetailSection>
        )}

        {/* Notes */}
        <InlineTextarea
          label={t('inventory.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('inventory.editor.notes')}
          rows={4}
        />

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('inventory.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('inventory.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
