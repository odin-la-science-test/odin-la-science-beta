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

import { useCreatePlate } from '../hooks';
import { type MicroPlateFormData, microplateFormSchema } from '../schema';
import type { MicroPlate } from '../types';

// ===============================================================
// PLATE EDITOR - Create a microplate
// ===============================================================

const PLATE_FORMATS = ['6', '12', '24', '48', '96', '384'] as const;

interface PlateEditorProps {
  onSaved: (plate: MicroPlate) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function PlateEditor({ onSaved, onCancel, moduleKey }: Readonly<PlateEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<MicroPlateFormData>({
    moduleKey,
    schema: microplateFormSchema,
    defaults: { name: '', format: '', description: '' },
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = form;
  const createPlate = useCreatePlate();
  const isPending = createPlate.isPending;

  const onSubmit = async (data: MicroPlateFormData) => {
    try {
      const result = await createPlate.mutateAsync(data);
      clearDraft();
      onSaved(result);
      toast({ title: t('microplate.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('microplate.saveError'), variant: 'destructive' });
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
          label={t('microplate.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('microplate.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('microplate.format')}
          error={errors.format?.message ? t(errors.format.message) : undefined}
        >
          <Controller
            name="format"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder={t('microplate.formatPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {PLATE_FORMATS.map((fmt) => (
                    <SelectItem key={fmt} value={fmt}>
                      {fmt} {t('microplate.wells')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>

        <SidebarFormField label={t('microplate.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('microplate.descriptionPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('microplate.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('microplate.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
