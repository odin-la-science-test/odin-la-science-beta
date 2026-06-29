import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ChevronRight, Clock, Package, Trash2 } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import { Badge, DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteSignet, useSignetDetail, useUpdateSignet } from '../hooks';
import type { Signet, UpdateSignetRequest } from '../types';
import { SignetItemsList } from './signet-items-list';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNET DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface SignetFormValues {
  name: string;
  description: string;
}

interface SignetDetailPanelProps {
  collection: Signet;
  onClose: () => void;
  onEdit?: () => void;
}

export function SignetDetailPanel({
  collection: initialCollection,
  onClose,
}: Readonly<SignetDetailPanelProps>) {
  // Get fresh data from React Query cache (refreshes after undo/redo invalidation)
  const { data: freshCollection } = useSignetDetail(initialCollection.id);
  const collection = freshCollection ?? initialCollection;

  const { t } = useTranslation();
  const navigate = useNavigate();
  const deleteMutation = useDeleteSignet();
  const updateMutation = useUpdateSignet();

  const form = useForm<SignetFormValues>({
    defaultValues: {
      name: collection.name,
      description: collection.description ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<SignetFormValues, UpdateSignetRequest>({
    form,
    updateMutation,
    entityId: collection.id,
    entityValues: {
      name: collection.name,
      description: collection.description ?? '',
    },
  });

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(collection.id);
      toast({ title: t('signets.deleted') });
      onClose();
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('signets.deleteError'), variant: 'destructive' });
    }
  };

  return (
    <DetailPanelContent
      title={collection.name}
      subtitle={collection.description ?? undefined}
      badge={
        <Badge variant="secondary" size="sm" className="gap-1">
          <Package className="h-3 w-3" strokeWidth={1.5} />
          {t('signets.itemCount', { count: (collection.items ?? []).length })}
        </Badge>
      }
      actions={
        <div className="flex items-center gap-1.5">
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
        </div>
      }
    >
      <div className="space-y-6">
        {/* Editable fields */}
        <InlineText
          label={t('signets.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('signets.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('signets.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('signets.descriptionPlaceholder')}
          rows={4}
        />

        {/* Items — quick peek here; full browsable collection in the drill-down (#169) */}
        <DetailSection title={t('signets.items')} icon={Package}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void navigate(`/lab/signets/${collection.id}`)}
            className="mb-3 w-full justify-between gap-1.5 text-xs"
          >
            {t('signets.browseItems', { count: (collection.items ?? []).length })}
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
          <SignetItemsList collection={collection} />
        </DetailSection>

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow label={t('signets.addedAt')} value={formatDateTime(collection.createdAt)} />
          <DetailRow label={t('signets.updatedAt')} value={formatDateTime(collection.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
