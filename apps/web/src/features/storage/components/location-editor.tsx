import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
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

import { useCreateLocation, useMyLocations } from '../hooks';
import { type StorageLocationFormData, storageLocationFormSchema } from '../schema';
import type { StorageLocation } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// LOCATION EDITOR - Create a storage location
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface LocationEditorProps {
  onSaved: (item: StorageLocation) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function LocationEditor({ onSaved, onCancel, moduleKey }: Readonly<LocationEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<StorageLocationFormData>({
    moduleKey,
    schema: storageLocationFormSchema,
    defaults: {
      name: '',
      type: 'ROOM',
      parentLocationId: '',
      temperature: '',
      description: '',
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const createLocation = useCreateLocation();
  const isPending = createLocation.isPending;
  const { data: existingLocations } = useMyLocations();

  const onSubmit = async (data: StorageLocationFormData) => {
    try {
      const payload = {
        name: data.name,
        type: data.type,
        parentLocationId: data.parentLocationId !== '' ? Number(data.parentLocationId) : undefined,
        temperature: data.temperature !== '' ? Number(data.temperature) : undefined,
        description: data.description || undefined,
      };

      const result = await createLocation.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('storage.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('storage.saveError'),
        variant: 'destructive',
      });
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
          label={t('storage.editor.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input {...register('name')} placeholder={t('storage.editor.name')} autoFocus />
        </SidebarFormField>

        {/* Type */}
        <SidebarFormField label={t('storage.editor.type')}>
          <LabelSelect
            module="storage"
            category="LOCATION_TYPE"
            value={watch('type') || null}
            onChange={(v) => setValue('type', v)}
          />
        </SidebarFormField>

        {/* Parent location */}
        <SidebarFormField label={t('storage.editor.parentLocation')}>
          <Select
            value={String(watch('parentLocationId') ?? '')}
            onValueChange={(v) => setValue('parentLocationId', v === '' ? '' : Number(v))}
          >
            <SelectTrigger>
              <SelectValue placeholder={t('storage.editor.noParent')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">{t('storage.editor.noParent')}</SelectItem>
              {existingLocations?.map((loc) => (
                <SelectItem key={loc.id} value={String(loc.id)}>
                  {loc.fullPath ?? loc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SidebarFormField>

        {/* Temperature */}
        <SidebarFormField label={t('storage.editor.temperature')}>
          <Input
            {...register('temperature')}
            type="number"
            placeholder={t('storage.editor.temperaturePlaceholder')}
          />
        </SidebarFormField>

        {/* Description */}
        <SidebarFormField label={t('storage.editor.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('storage.editor.description')}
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
          {isPending ? t('common.loading') : t('storage.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
