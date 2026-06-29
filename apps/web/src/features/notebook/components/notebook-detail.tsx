import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';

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

import { useDeleteNotebook, useNotebookDetail, useUpdateNotebook } from '../hooks';
import type { Notebook, UpdateNotebookRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface NotebookFormValues {
  name: string;
  description: string;
}

interface NotebookDetailProps {
  notebook: Notebook;
  onClose: () => void;
}

export function NotebookDetailPanel({
  notebook: initialNotebook,
  onClose,
}: Readonly<NotebookDetailProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deleteMutation = useDeleteNotebook();
  const updateMutation = useUpdateNotebook();

  const { data: freshNotebook } = useNotebookDetail(initialNotebook.id);
  const notebook = freshNotebook ?? initialNotebook;

  const entityValues: NotebookFormValues = {
    name: notebook.name,
    description: notebook.description ?? '',
  };

  const form = useForm<NotebookFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    NotebookFormValues,
    UpdateNotebookRequest
  >({
    form,
    updateMutation,
    entityId: notebook.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(notebook.id);
    toast({ title: t('notebook.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={notebook.name}
      subtitle={`${notebook.entryCount} ${t('notebook.entries')}`}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('notebook.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('notebook.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('notebook.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('notebook.descriptionPlaceholder')}
          rows={4}
        />

        {/* Navigate to entries */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/notebook/${notebook.id}`)}
        >
          <BookOpen className="h-3.5 w-3.5" />
          {t('notebook.viewEntries')} ({notebook.entryCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Read-only metadata */}
        <DetailSection title={t('notebook.info')} icon={Clock}>
          <DetailRow label={t('notebook.createdAt')} value={formatDateTime(notebook.createdAt)} />
          <DetailRow label={t('notebook.updatedAt')} value={formatDateTime(notebook.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
