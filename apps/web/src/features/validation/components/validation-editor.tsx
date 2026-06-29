import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';
import { formatUserName } from '@/lib/format';
// Import the singleton directly (not the barrel) to avoid the module-registry import cycle.
import { registry } from '@/lib/module-registry/registry';
import { useAuthStore } from '@/stores/auth-store';

import { useCreateValidation } from '../hooks';
import { type ValidationFormData, validationFormSchema } from '../schema';
import type { QualityValidation } from '../types';

// ===============================================================================
// VALIDATION EDITOR - Create a quality validation request
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ===============================================================================

interface ValidationEditorProps {
  onSaved: (item: QualityValidation) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function ValidationEditor({
  onSaved,
  onCancel,
  moduleKey,
}: Readonly<ValidationEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ValidationFormData>({
    moduleKey,
    schema: validationFormSchema,
    defaults: { sourceModule: '', entityId: 0, comments: '' },
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = form;

  const createValidation = useCreateValidation();
  const isPending = createValidation.isPending;
  const user = useAuthStore((s) => s.user);

  // Allow-list of source modules from the registry (OWASP ASVS 5.1.3): free text
  // produced unresolvable cross-module refs. The stored value is the module id,
  // matching the `<sourceModule> #<entityId>` display format used elsewhere.
  const sourceModuleOptions = registry.getAll().map((mod) => ({
    value: mod.id,
    label: t(mod.translationKey),
  }));

  const onSubmit = async (data: ValidationFormData) => {
    try {
      const payload = {
        sourceModule: data.sourceModule,
        entityId: data.entityId,
        // submittedBy is a required "who submitted" name on the contract — default
        // to the current user (the old client never sent it, so create 400'd).
        submittedBy: user ? formatUserName(user) : '',
        comments: data.comments || undefined,
      };

      const result = await createValidation.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('validation.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('validation.saveError'), variant: 'destructive' });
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
        {/* Source Module */}
        <SidebarFormField
          label={t('validation.editor.sourceModule')}
          error={errors.sourceModule?.message ? t(errors.sourceModule.message) : undefined}
        >
          <Controller
            control={control}
            name="sourceModule"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger autoFocus>
                  <SelectValue placeholder={t('validation.editor.sourceModulePlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {sourceModuleOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>

        {/* Entity ID */}
        <SidebarFormField
          label={t('validation.editor.entityId')}
          error={errors.entityId?.message ? t(errors.entityId.message) : undefined}
        >
          <Input {...register('entityId', { valueAsNumber: true })} type="number" placeholder="1" />
        </SidebarFormField>

        {/* Comments */}
        <SidebarFormField label={t('validation.editor.comments')}>
          <Textarea
            {...register('comments')}
            placeholder={t('validation.editor.commentsPlaceholder')}
            rows={4}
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
          {isPending ? t('common.loading') : t('validation.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
