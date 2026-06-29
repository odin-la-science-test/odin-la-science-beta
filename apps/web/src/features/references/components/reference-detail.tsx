import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, ExternalLink, Trash2 } from 'lucide-react';

import { Badge, DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteReference, useReferenceDetail, useUpdateReference } from '../hooks';
import { getReferenceTypeLabelKey, type Reference, type UpdateReferenceRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCE DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface ReferenceFormValues {
  title: string;
  authors: string;
  journal: string;
  doi: string;
  tags: string;
  notes: string;
}

interface Props {
  item: Reference;
  onClose: () => void;
  onEdit?: () => void;
}

export function ReferenceDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useReferenceDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteReference();
  const updateMutation = useUpdateReference();

  const entityValues: ReferenceFormValues = {
    title: item.title,
    authors: item.authors ?? '',
    journal: item.journal ?? '',
    doi: item.doi ?? '',
    tags: item.tags ?? '',
    notes: item.notes ?? '',
  };

  const form = useForm<ReferenceFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ReferenceFormValues,
    UpdateReferenceRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('references.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={item.title}
      subtitle={item.authors ?? undefined}
      badge={
        item.type ? (
          <Badge variant="outline" size="sm">
            {t(getReferenceTypeLabelKey(item.type))}
          </Badge>
        ) : undefined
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
        <InlineText
          label={t('references.detail.title')}
          registration={form.register('title')}
          onFieldBlur={() => handleFieldBlur('title')}
          placeholder={t('references.editor.title')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('references.detail.authors')}
          registration={form.register('authors')}
          onFieldBlur={() => handleFieldBlur('authors')}
          placeholder={t('references.editor.authors')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('references.detail.journal')}
          registration={form.register('journal')}
          onFieldBlur={() => handleFieldBlur('journal')}
          placeholder={t('references.editor.journal')}
          saveStatus={saveStatus}
        />

        {item.year && (
          <DetailSection title={t('references.detail.year')}>
            <DetailRow label={t('references.detail.year')} value={String(item.year)} />
          </DetailSection>
        )}

        <InlineText
          label={t('references.detail.doi')}
          registration={form.register('doi')}
          onFieldBlur={() => handleFieldBlur('doi')}
          placeholder={t('references.editor.doi')}
          saveStatus={saveStatus}
        />
        {item.doi && (
          <a
            href={`https://doi.org/${item.doi}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            {t('references.detail.openDoi')}
          </a>
        )}

        {item.abstractText && (
          <DetailSection title={t('references.detail.abstract')}>
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">{item.abstractText}</p>
          </DetailSection>
        )}

        <InlineText
          label={t('references.detail.tags')}
          registration={form.register('tags')}
          onFieldBlur={() => handleFieldBlur('tags')}
          placeholder={t('references.editor.tags')}
          saveStatus={saveStatus}
        />

        {item.pdfUrl &&
          (item.pdfUrl.startsWith('https://') || item.pdfUrl.startsWith('http://')) && (
            <DetailSection title={t('references.detail.pdfUrl')}>
              <a
                href={item.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                {t('references.detail.openPdf')}
              </a>
            </DetailSection>
          )}

        <InlineTextarea
          label={t('references.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('references.editor.notes')}
          rows={4}
        />

        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('references.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('references.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
