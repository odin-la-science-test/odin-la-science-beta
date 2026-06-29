import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useArchiveDetail, useDeleteArchive, useUpdateArchive } from '../hooks';
import type { ArchiveEntry, UpdateArchiveEntryRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ARCHIVE DETAIL PANEL - View archived entity with inline-editable metadata
// ═══════════════════════════════════════════════════════════════════════════

interface ArchiveFormValues {
  tags: string;
  notes: string;
}

interface Props {
  item: ArchiveEntry;
  onClose: () => void;
  onEdit?: () => void;
}

export function ArchiveDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useArchiveDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteArchive();
  const updateMutation = useUpdateArchive();

  const form = useForm<ArchiveFormValues>({
    defaultValues: {
      tags: item.tags ?? '',
      notes: item.notes ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ArchiveFormValues,
    UpdateArchiveEntryRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: {
      tags: item.tags ?? '',
      notes: item.notes ?? '',
    },
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('archive.deleted') });
    onClose();
  };

  // Parse snapshot JSON for display
  let formattedSnapshot = item.entitySnapshot;
  try {
    formattedSnapshot = JSON.stringify(JSON.parse(item.entitySnapshot), null, 2);
  } catch {
    // Keep raw string if not valid JSON
  }

  return (
    <DetailPanelContent
      title={item.entityType}
      subtitle={`${item.sourceModule} #${item.entityId}`}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        {/* Source info */}
        <DetailSection title={t('archive.detail.source')} icon={Clock}>
          <DetailRow label={t('archive.detail.sourceModule')} value={item.sourceModule} />
          <DetailRow label={t('archive.detail.entityType')} value={item.entityType} />
          <DetailRow label={t('archive.detail.entityId')} value={String(item.entityId)} />
          <DetailRow
            label={t('archive.detail.archivedAt')}
            value={formatDateTime(item.archivedAt)}
          />
        </DetailSection>

        {/* Editable tags */}
        <InlineText
          label={t('archive.detail.tags')}
          registration={form.register('tags')}
          onFieldBlur={() => handleFieldBlur('tags')}
          placeholder={t('archive.editor.tags')}
          saveStatus={saveStatus}
        />

        {/* Editable notes */}
        <InlineTextarea
          label={t('archive.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('archive.editor.notes')}
          rows={3}
        />

        {/* Entity snapshot (read-only formatted JSON) */}
        <DetailSection title={t('archive.detail.snapshot')}>
          <pre className="max-h-80 overflow-x-auto overflow-y-auto rounded-md bg-muted/50 p-3 font-mono text-xs break-all whitespace-pre-wrap">
            {formattedSnapshot}
          </pre>
        </DetailSection>

        {/* Metadata */}
        <DetailSection title={t('archive.detail.metadata')} icon={Clock}>
          <DetailRow label={t('archive.detail.createdAt')} value={formatDateTime(item.createdAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
