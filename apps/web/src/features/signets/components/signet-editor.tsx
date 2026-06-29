import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateSignet } from '../hooks';
import { type SignetFormData, signetFormSchema } from '../schema';
import type { Signet } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNET EDITOR - Create a signet
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface SignetEditorProps {
  onSaved: (signet: Signet) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function SignetEditor({ onSaved, onCancel, moduleKey }: Readonly<SignetEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<SignetFormData>({
    moduleKey,
    schema: signetFormSchema,
    defaults: { name: '', description: '' },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createSignet = useCreateSignet();
  const isPending = createSignet.isPending;

  const onSubmit = async (data: SignetFormData) => {
    try {
      const payload = {
        name: data.name,
        description: data.description || undefined,
      };

      const result = await createSignet.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('signets.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('signets.saveError'), variant: 'destructive' });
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
        {/* Name */}
        <SidebarFormField
          label={t('signets.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input {...register('name')} placeholder={t('signets.namePlaceholder')} autoFocus />
        </SidebarFormField>

        {/* Description */}
        <SidebarFormField label={t('signets.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('signets.descriptionPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('signets.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('signets.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
