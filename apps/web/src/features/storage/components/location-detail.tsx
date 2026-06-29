import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Trash2 } from 'lucide-react';

import { Badge, DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteLocation, useLocationDetail, useUpdateLocation } from '../hooks';
import type { StorageLocation, UpdateStorageLocationRequest } from '../types';
import { getStorageTypeLabelKey, STORAGE_TYPE_BADGE_VARIANT } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// LOCATION DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface LocationFormValues {
  name: string;
  description: string;
}

interface Props {
  item: StorageLocation;
  onClose: () => void;
  onEdit?: () => void;
}

export function LocationDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useLocationDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteLocation();
  const updateMutation = useUpdateLocation();
  const form = useForm<LocationFormValues>({
    defaultValues: {
      name: item.name,
      description: item.description ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    LocationFormValues,
    UpdateStorageLocationRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: {
      name: item.name,
      description: item.description ?? '',
    },
  });

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(item.id);
      toast({ title: t('storage.deleted') });
      onClose();
    } catch {
      // useDeleteLocation is a plain manual mutation (no optimistic onError to
      // delegate to), so the failure is surfaced here (#293) — e.g. the backend
      // 400 when the location still has live children.
      toast({ title: t('storage.deleteError'), variant: 'destructive' });
    }
  };

  return (
    <DetailPanelContent
      title={item.name}
      subtitle={item.fullPath ?? undefined}
      badge={
        <Badge variant={STORAGE_TYPE_BADGE_VARIANT[item.type] ?? 'outline'} size="sm">
          {t(getStorageTypeLabelKey(item.type))}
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
          <Trash2 className="h-3 w-3" aria-hidden="true" />
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Editable name */}
        <InlineText
          label={t('storage.detail.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('storage.editor.name')}
          saveStatus={saveStatus}
        />

        {/* Type */}
        <DetailSection title={t('storage.detail.type')}>
          <DetailRow
            label={t('storage.detail.type')}
            value={
              <Badge variant={STORAGE_TYPE_BADGE_VARIANT[item.type] ?? 'outline'} size="sm">
                {t(getStorageTypeLabelKey(item.type))}
              </Badge>
            }
          />
        </DetailSection>

        {/* Hierarchy */}
        {item.fullPath && (
          <DetailSection title={t('storage.detail.path')}>
            <DetailRow label={t('storage.detail.path')} value={item.fullPath} />
          </DetailSection>
        )}

        {/* Temperature */}
        {item.temperature != null && (
          <DetailSection title={t('storage.detail.temperature')}>
            <DetailRow label={t('storage.detail.temperature')} value={`${item.temperature} °C`} />
          </DetailSection>
        )}

        {/* Description */}
        <InlineTextarea
          label={t('storage.detail.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('storage.editor.description')}
          rows={4}
        />

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow label={t('storage.detail.createdAt')} value={formatDateTime(item.createdAt)} />
          <DetailRow label={t('storage.detail.updatedAt')} value={formatDateTime(item.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
