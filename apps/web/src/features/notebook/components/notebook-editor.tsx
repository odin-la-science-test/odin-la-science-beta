import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateNotebook } from '../hooks';
import { type NotebookFormData, notebookFormSchema } from '../schema';
import type { Notebook } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK EDITOR - Create a notebook
// ═══════════════════════════════════════════════════════════════════════════

interface NotebookEditorProps {
  onSaved: (notebook: Notebook) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function NotebookEditor({ onSaved, onCancel, moduleKey }: Readonly<NotebookEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<NotebookFormData>({
    moduleKey,
    schema: notebookFormSchema,
    defaults: { name: '', description: '' },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;
  const createNotebook = useCreateNotebook();
  const isPending = createNotebook.isPending;

  const onSubmit = async (data: NotebookFormData) => {
    try {
      const result = await createNotebook.mutateAsync(data);
      clearDraft();
      onSaved(result);
      toast({ title: t('notebook.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('notebook.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        <SidebarFormField
          label={t('notebook.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('notebook.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField label={t('notebook.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('notebook.descriptionPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('notebook.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('notebook.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
