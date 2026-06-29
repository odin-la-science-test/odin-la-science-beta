import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Clock, Copy, Network } from 'lucide-react';

import {
  Badge,
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import {
  InlineTagInput,
  InlineText,
  InlineTextarea,
} from '@/components/modules/shared/inline-fields';
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useCreateEntry, useDeleteEntry, useUpdateEntry } from '../hooks';
import type { NotebookEntry, UpdateNotebookEntryRequest } from '../types';
import {
  getAlertPriorityLabelKey,
  getEntryStatusLabelKey,
  getEntryTemplateLabelKey,
} from '../types';
import { EntryLifecycleActions } from './entry-lifecycle-actions';

// ═══════════════════════════════════════════════════════════════════════════
// ENTRY DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface EntryFormValues {
  title: string;
  content: string;
  tags: string[];
}

interface EntryDetailProps {
  entry: NotebookEntry;
  onClose: () => void;
}

export function EntryDetailPanel({ entry, onClose }: Readonly<EntryDetailProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const notebookId = entry.notebookId;
  const deleteMutation = useDeleteEntry(notebookId);
  const updateMutation = useUpdateEntry(notebookId);
  const createEntry = useCreateEntry(notebookId);

  // Adapt updateMutation for useInlineAutoSave (expects mutateAsync(id, data))
  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdateNotebookEntryRequest }) =>
      updateMutation.mutateAsync({ entryId: id, data }),
  };

  const entityValues: EntryFormValues = {
    title: entry.title,
    content: entry.content ?? '',
    tags: entry.tags ?? [],
  };

  const form = useForm<EntryFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    EntryFormValues,
    UpdateNotebookEntryRequest
  >({
    form,
    updateMutation: adaptedMutation,
    entityId: entry.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(entry.id);
    toast({ title: t('notebook.entry.deleted') });
    onClose();
  };

  const handleDuplicate = async () => {
    try {
      await createEntry.mutateAsync({
        title: `${entry.title} (copie)`,
        content: entry.content ?? undefined,
        entryDate: new Date().toISOString().split('T')[0]!,
        tags: entry.tags,
        template: entry.template,
        status: 'DRAFT',
        alertPriority: entry.alertPriority ?? undefined,
        dueDate: entry.dueDate ?? undefined,
        sopId: entry.sopId ?? undefined,
      });
      toast({ title: t('notebook.entry.duplicated') });
    } catch {
      toast({ title: t('notebook.entry.duplicateError'), variant: 'destructive' });
    }
  };

  let statusVariant: 'success' | 'secondary' | 'outline' = 'outline';
  if (entry.status === 'SIGNED') statusVariant = 'success';
  else if (entry.status === 'IN_REVIEW') statusVariant = 'secondary';

  return (
    <DetailPanelContent
      title={entry.title}
      subtitle={new Date(entry.entryDate).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })}
      actions={
        <div className="flex gap-1.5">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleDuplicate()}
                  disabled={createEntry.isPending}
                  className="h-7 gap-1.5 text-xs"
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('notebook.entry.duplicate')}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
        </div>
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('notebook.entry.title')}
          registration={form.register('title')}
          onFieldBlur={() => handleFieldBlur('title')}
          placeholder={t('notebook.entry.titlePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('notebook.entry.content')}
          registration={form.register('content')}
          onFieldBlur={() => handleFieldBlur('content')}
          placeholder={t('notebook.entry.contentPlaceholder')}
          rows={8}
        />

        <InlineTagInput<EntryFormValues>
          label={t('notebook.entry.tags')}
          name="tags"
          control={form.control}
          onFieldBlur={() => handleFieldBlur('tags')}
          placeholder={t('notebook.entry.addTag')}
        />

        {/* Lifecycle header */}
        <div className="flex flex-wrap gap-2">
          <Badge variant={statusVariant} size="sm">
            {t(getEntryStatusLabelKey(entry.status))}
          </Badge>
          <Badge variant="outline" size="sm">
            {t(getEntryTemplateLabelKey(entry.template))}
          </Badge>
          {entry.alertPriority && (
            <Badge
              variant={
                entry.alertPriority === 'CRITICAL' || entry.alertPriority === 'HIGH'
                  ? 'destructive'
                  : 'secondary'
              }
              size="sm"
            >
              {t(getAlertPriorityLabelKey(entry.alertPriority))}
            </Badge>
          )}
        </div>

        {/* Open the Stitch-style block canvas for this entry */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-1.5"
          onClick={() => void navigate(`/lab/notebook/${notebookId}/canvas/${entry.id}`)}
        >
          <Network className="h-4 w-4" />
          {t('notebook.canvas.open')}
        </Button>

        {/* Lifecycle actions — the AgDR-LOCAL-0011 four-eyes signing workflow */}
        <EntryLifecycleActions entry={entry} />

        {entry.dueDate && (
          <DetailRow
            label={t('notebook.entry.dueDate')}
            value={new Date(entry.dueDate).toLocaleDateString()}
          />
        )}

        {/* Read-only metadata */}
        <DetailSection title={t('notebook.info')} icon={Clock}>
          <DetailRow
            label={t('notebook.entry.entryDate')}
            value={new Date(entry.entryDate).toLocaleDateString()}
          />
          {entry.signedBy && (
            <DetailRow label={t('notebook.entry.signedBy')} value={entry.signedBy} />
          )}
          {entry.signedAt && (
            <DetailRow
              label={t('notebook.entry.signedAt')}
              value={new Date(entry.signedAt).toLocaleDateString()}
            />
          )}
          {entry.counterSignedBy && (
            <DetailRow label={t('notebook.entry.counterSignedBy')} value={entry.counterSignedBy} />
          )}
          {entry.counterSignedAt && (
            <DetailRow
              label={t('notebook.entry.counterSignedAt')}
              value={new Date(entry.counterSignedAt).toLocaleDateString()}
            />
          )}
          <DetailRow
            label={t('notebook.entry.createdAt')}
            value={formatDateTime(entry.createdAt)}
          />
          <DetailRow
            label={t('notebook.entry.updatedAt')}
            value={formatDateTime(entry.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
