import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateArchive } from '../hooks';
import { type ArchiveEntryFormData, archiveEntryFormSchema } from '../schema';
import type { ArchiveEntry } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ARCHIVE EDITOR - Create an archive entry (manual for MVP)
// ═══════════════════════════════════════════════════════════════════════════

interface ArchiveEditorProps {
  onSaved: (item: ArchiveEntry) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function ArchiveEditor({ onSaved, onCancel, moduleKey }: Readonly<ArchiveEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ArchiveEntryFormData>({
    moduleKey,
    schema: archiveEntryFormSchema,
    defaults: {
      sourceModule: '',
      entityId: 0,
      entityType: '',
      entitySnapshot: '',
      tags: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createArchive = useCreateArchive();
  const isPending = createArchive.isPending;

  const onSubmit = async (data: ArchiveEntryFormData) => {
    try {
      const payload = {
        sourceModule: data.sourceModule,
        entityId: data.entityId,
        entityType: data.entityType,
        entitySnapshot: data.entitySnapshot,
        tags: data.tags || undefined,
        notes: data.notes || undefined,
      };

      const result = await createArchive.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('archive.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('archive.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Source module */}
        <SidebarFormField
          label={t('archive.editor.sourceModule')}
          error={errors.sourceModule?.message ? t(errors.sourceModule.message) : undefined}
        >
          <Input
            {...register('sourceModule')}
            placeholder={t('archive.editor.sourceModulePlaceholder')}
            autoFocus
          />
        </SidebarFormField>

        {/* Entity ID */}
        <SidebarFormField
          label={t('archive.editor.entityId')}
          error={errors.entityId?.message ? t(errors.entityId.message) : undefined}
        >
          <Input
            {...register('entityId', { valueAsNumber: true })}
            type="number"
            min={1}
            placeholder="1"
          />
        </SidebarFormField>

        {/* Entity type */}
        <SidebarFormField
          label={t('archive.editor.entityType')}
          error={errors.entityType?.message ? t(errors.entityType.message) : undefined}
        >
          <Input
            {...register('entityType')}
            placeholder={t('archive.editor.entityTypePlaceholder')}
          />
        </SidebarFormField>

        {/* Entity snapshot (JSON) */}
        <SidebarFormField
          label={t('archive.editor.entitySnapshot')}
          error={errors.entitySnapshot?.message ? t(errors.entitySnapshot.message) : undefined}
        >
          <Textarea
            {...register('entitySnapshot')}
            placeholder={t('archive.editor.snapshotPlaceholder')}
            rows={6}
            className="font-mono text-xs"
            spellCheck={false}
          />
        </SidebarFormField>

        {/* Tags */}
        <SidebarFormField label={t('archive.editor.tags')}>
          <Input {...register('tags')} placeholder={t('archive.editor.tagsPlaceholder')} />
        </SidebarFormField>

        {/* Notes */}
        <SidebarFormField label={t('archive.editor.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('archive.editor.notesPlaceholder')}
            rows={3}
          />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('archive.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
