import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { CellCultureDtoStatus } from '@/api/generated/schemas';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, Input, Textarea, ToggleGroup } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateCulture } from '../hooks';
import { type CultureFormData, cultureFormSchema } from '../schema';
import type { CellCulture, CultureStatus } from '../types';
import { getCultureStatusLabel } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// CULTURE EDITOR - Create a cell culture
// ═══════════════════════════════════════════════════════════════════════════

interface CultureEditorProps {
  onSaved: (culture: CellCulture) => void;
  onCancel: () => void;
  moduleKey: string;
}

const STATUS_OPTIONS: CultureStatus[] = Object.values(CellCultureDtoStatus);

export function CultureEditor({ onSaved, onCancel, moduleKey }: Readonly<CultureEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<CultureFormData>({
    moduleKey,
    schema: cultureFormSchema,
    defaults: {
      name: '',
      species: '',
      strain: '',
      status: 'ACTIVE',
      origin: '',
      notes: '',
      confluencePercent: '',
      nextPassageDate: '',
      flaskCount: '',
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const createCulture = useCreateCulture();
  const isPending = createCulture.isPending;
  const currentStatus = watch('status');

  const statusOptions = STATUS_OPTIONS.map((status) => ({
    value: status,
    label: getCultureStatusLabel(status, t),
  }));

  const onSubmit = async (data: CultureFormData) => {
    try {
      const result = await createCulture.mutateAsync({
        ...data,
        species: data.species || undefined,
        strain: data.strain || undefined,
        status: STATUS_OPTIONS.find((s) => s === data.status),
        origin: data.origin || undefined,
        notes: data.notes || undefined,
        confluencePercent:
          data.confluencePercent === '' ? undefined : Number(data.confluencePercent),
        nextPassageDate: data.nextPassageDate || undefined,
        flaskCount: data.flaskCount === '' ? undefined : Number(data.flaskCount),
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('cellCulture.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('cellCulture.saveError'),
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
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        <SidebarFormField
          label={t('cellCulture.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('cellCulture.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.species')}>
          <Controller
            name="species"
            control={form.control}
            render={({ field }) => (
              <LabelSelect
                module="cell-culture"
                category="SPECIES"
                value={field.value || null}
                onChange={field.onChange}
                placeholder={t('cellCulture.speciesPlaceholder')}
              />
            )}
          />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.strain')}>
          <Input {...register('strain')} placeholder={t('cellCulture.strainPlaceholder')} />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.origin')}>
          <Controller
            name="origin"
            control={form.control}
            render={({ field }) => (
              <LabelSelect
                module="cell-culture"
                category="ORIGIN"
                value={field.value || null}
                onChange={field.onChange}
                placeholder={t('cellCulture.originPlaceholder')}
              />
            )}
          />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.status')}>
          <ToggleGroup
            value={currentStatus}
            onChange={(val) => setValue('status', val)}
            options={statusOptions}
            aria-label={t('cellCulture.status')}
          />
        </SidebarFormField>

        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('cellCulture.confluencePercent')}
            error={
              errors.confluencePercent?.message ? t(errors.confluencePercent.message) : undefined
            }
          >
            <Input
              {...register('confluencePercent')}
              type="number"
              min={0}
              max={100}
              step={1}
              placeholder="0–100"
            />
          </SidebarFormField>

          <SidebarFormField
            label={t('cellCulture.flaskCount')}
            error={errors.flaskCount?.message ? t(errors.flaskCount.message) : undefined}
          >
            <Input {...register('flaskCount')} type="number" min={0} step={1} placeholder="0" />
          </SidebarFormField>
        </div>

        <SidebarFormField label={t('cellCulture.nextPassageDate')}>
          <Input {...register('nextPassageDate')} type="date" />
        </SidebarFormField>

        <SidebarFormField label={t('cellCulture.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('cellCulture.notesPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('cellCulture.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('cellCulture.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
