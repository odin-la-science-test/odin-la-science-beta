import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Download } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { fileStorageApi } from '../api';
import { useDeleteFile, useFileDetail, useUpdateFile } from '../hooks';
import type { StoredFile, UpdateStoredFileRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// FILE DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface FileFormValues {
  name: string;
  description: string;
}

interface Props {
  item: StoredFile;
  onClose: () => void;
  onEdit?: () => void;
}

export function FileDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useFileDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteFile();
  const updateMutation = useUpdateFile();
  const form = useForm<FileFormValues>({
    defaultValues: {
      name: item.name,
      description: item.description ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    FileFormValues,
    UpdateStoredFileRequest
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
      toast({ title: t('fileStorage.deleted') });
      onClose();
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('common.deleteError'),
        variant: 'destructive',
      });
    }
  };

  const handleDownload = () => {
    const url = fileStorageApi.getDownloadUrl(item.id);
    window.open(url, '_blank');
  };

  return (
    <DetailPanelContent
      title={item.name}
      subtitle={item.originalFilename}
      actions={
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            aria-label={t('common.download')}
            className="h-7 gap-1.5 text-xs"
          >
            <Download className="h-3 w-3" />
          </Button>
          <DeleteButton
            onClick={() => void handleDelete()}
            disabled={deleteMutation.isPending}
            iconOnly
            confirmTitle={t('fileStorage.deleteTitle')}
            confirmDescription={t('fileStorage.deleteDesc', { name: item.name })}
          />
        </div>
      }
    >
      <div className="space-y-4">
        {/* Editable name */}
        <InlineText
          label={t('fileStorage.detail.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('fileStorage.editor.name')}
          saveStatus={saveStatus}
        />

        {/* File info */}
        <DetailSection title={t('fileStorage.detail.fileInfo')} icon={Clock}>
          <DetailRow
            label={t('fileStorage.detail.originalFilename')}
            value={item.originalFilename}
          />
          <DetailRow label={t('fileStorage.detail.size')} value={item.formattedSize} />
          <DetailRow label={t('fileStorage.detail.mimeType')} value={item.mimeType ?? '-'} />
          {item.path && <DetailRow label={t('fileStorage.detail.path')} value={item.path} />}
        </DetailSection>

        {/* Description */}
        <InlineTextarea
          label={t('fileStorage.detail.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('fileStorage.editor.description')}
          rows={4}
        />

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('fileStorage.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('fileStorage.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
