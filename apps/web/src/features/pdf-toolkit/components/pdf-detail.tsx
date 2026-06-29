import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Download, Scissors } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText } from '@/components/modules/shared/inline-fields';
import { Button, Input } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { pdfToolkitApi } from '../api';
import {
  useDeletePdfDocument,
  usePdfDocumentDetail,
  useSplitPdf,
  useUpdatePdfDocument,
} from '../hooks';
import type { PdfDocument, UpdatePdfDocumentRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// PDF DETAIL PANEL — inline rename + download + split (per-page / extract range)
// ═══════════════════════════════════════════════════════════════════════════

interface PdfFormValues {
  name: string;
}

interface Props {
  item: PdfDocument;
  onClose: () => void;
  onEdit?: () => void;
}

export function PdfDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = usePdfDocumentDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeletePdfDocument();
  const updateMutation = useUpdatePdfDocument();
  const splitMutation = useSplitPdf();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const form = useForm<PdfFormValues>({ defaultValues: { name: item.name } });
  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    PdfFormValues,
    UpdatePdfDocumentRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: { name: item.name },
  });

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(item.id);
      toast({ title: t('pdfToolkit.deleted') });
      onClose();
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('common.deleteError'), variant: 'destructive' });
    }
  };

  const handleDownload = () => {
    window.open(pdfToolkitApi.getDownloadUrl(item.id), '_blank');
  };

  const handleSplitPerPage = async () => {
    try {
      const parts = await splitMutation.mutateAsync({ id: item.id, data: {} });
      toast({ title: t('pdfToolkit.split.done', { count: parts.length }) });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('pdfToolkit.split.error'),
        variant: 'destructive',
      });
    }
  };

  const handleExtract = async () => {
    const start = Number(from);
    const end = Number(to);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start) {
      toast({ title: t('pdfToolkit.split.invalidRange'), variant: 'destructive' });
      return;
    }
    try {
      const parts = await splitMutation.mutateAsync({
        id: item.id,
        data: { ranges: [{ start, end }] },
      });
      toast({ title: t('pdfToolkit.split.done', { count: parts.length }) });
      setFrom('');
      setTo('');
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('pdfToolkit.split.error'),
        variant: 'destructive',
      });
    }
  };

  return (
    <DetailPanelContent
      title={item.name}
      subtitle={t('pdfToolkit.detail.pageCount', { count: item.pageCount })}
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
            confirmTitle={t('pdfToolkit.deleteTitle')}
            confirmDescription={t('pdfToolkit.deleteDesc', { name: item.name })}
          />
        </div>
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('pdfToolkit.detail.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('pdfToolkit.editor.name')}
          saveStatus={saveStatus}
        />

        <DetailSection title={t('pdfToolkit.detail.info')} icon={Clock}>
          <DetailRow label={t('pdfToolkit.detail.pages')} value={String(item.pageCount)} />
          <DetailRow label={t('pdfToolkit.detail.size')} value={item.formattedSize} />
        </DetailSection>

        <DetailSection title={t('pdfToolkit.split.title')} icon={Scissors}>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-1.5 text-xs"
            onClick={() => void handleSplitPerPage()}
            disabled={splitMutation.isPending}
          >
            <Scissors className="h-3 w-3" />
            {t('pdfToolkit.split.perPage')}
          </Button>
          <div className="mt-2 flex items-end gap-2">
            <div className="flex-1">
              <span className="text-xs text-muted-foreground">{t('pdfToolkit.split.from')}</span>
              <Input type="number" min={1} value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="flex-1">
              <span className="text-xs text-muted-foreground">{t('pdfToolkit.split.to')}</span>
              <Input type="number" min={1} value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => void handleExtract()}
              disabled={splitMutation.isPending || !from || !to}
            >
              {t('pdfToolkit.split.extract')}
            </Button>
          </div>
        </DetailSection>

        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('pdfToolkit.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('pdfToolkit.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
