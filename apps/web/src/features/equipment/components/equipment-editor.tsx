import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { EquipmentDtoStatus } from '@/api/generated/schemas';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, Input, Textarea, ToggleGroup } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMyLocations } from '@/features/storage/hooks';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateEquipment } from '../hooks';
import { type EquipmentFormData, equipmentFormSchema } from '../schema';
import type { Equipment, EquipmentStatus } from '../types';
import { getEquipmentStatusLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT EDITOR - Create an equipment item
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface EquipmentEditorProps {
  onSaved: (item: Equipment) => void;
  onCancel: () => void;
  moduleKey: string;
}

const STATUS_OPTIONS: EquipmentStatus[] = Object.values(EquipmentDtoStatus);

export function EquipmentEditor({ onSaved, onCancel, moduleKey }: Readonly<EquipmentEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<EquipmentFormData>({
    moduleKey,
    schema: equipmentFormSchema,
    defaults: {
      name: '',
      type: '',
      brand: '',
      model: '',
      serialNumber: '',
      status: 'OPERATIONAL',
      nextMaintenanceDate: '',
      locationId: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const createEquipment = useCreateEquipment();
  const isPending = createEquipment.isPending;
  const { data: locations } = useMyLocations();

  const currentStatus = watch('status');

  const statusOptions = STATUS_OPTIONS.map((status) => ({
    value: status,
    label: t(getEquipmentStatusLabelKey(status)),
  }));

  const onSubmit = async (data: EquipmentFormData) => {
    try {
      const payload = {
        name: data.name,
        type: data.type || undefined,
        brand: data.brand || undefined,
        model: data.model || undefined,
        serialNumber: data.serialNumber || undefined,
        status: data.status,
        nextMaintenanceDate: data.nextMaintenanceDate || undefined,
        locationId: data.locationId !== '' ? Number(data.locationId) : undefined,
        notes: data.notes || undefined,
      };

      const result = await createEquipment.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('equipment.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('equipment.saveError'), variant: 'destructive' });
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
          label={t('equipment.editor.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input {...register('name')} placeholder={t('equipment.editor.name')} autoFocus />
        </SidebarFormField>

        {/* Type — shared label vocabulary (CONVENTIONS §Labels), not free text */}
        <SidebarFormField label={t('equipment.editor.type')}>
          <LabelSelect
            module="equipment"
            category="EQUIPMENT_TYPE"
            value={watch('type') || null}
            onChange={(v) => setValue('type', v)}
          />
        </SidebarFormField>

        {/* Brand + Model row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('equipment.editor.brand')}>
            <LabelSelect
              module="equipment"
              category="EQUIPMENT_BRAND"
              value={watch('brand') || null}
              onChange={(v) => setValue('brand', v)}
            />
          </SidebarFormField>
          <SidebarFormField label={t('equipment.editor.model')}>
            <Input {...register('model')} placeholder={t('equipment.editor.model')} />
          </SidebarFormField>
        </div>

        {/* Serial Number */}
        <SidebarFormField label={t('equipment.editor.serialNumber')}>
          <Input {...register('serialNumber')} placeholder={t('equipment.editor.serialNumber')} />
        </SidebarFormField>

        {/* Status */}
        <SidebarFormField label={t('equipment.editor.status')}>
          <ToggleGroup
            options={statusOptions}
            value={currentStatus}
            onChange={(val) => setValue('status', val)}
            size="sm"
            aria-label={t('equipment.editor.status')}
          />
        </SidebarFormField>

        {/* Next maintenance date */}
        <SidebarFormField label={t('equipment.editor.nextMaintenanceDate')}>
          <Input {...register('nextMaintenanceDate')} type="date" />
        </SidebarFormField>

        {/* Location */}
        <SidebarFormField label={t('equipment.editor.location')}>
          <Controller
            name="locationId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : ''}
                onValueChange={(v) => field.onChange(v === '__none__' ? '' : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('equipment.editor.locationPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('equipment.editor.noLocation')}</SelectItem>
                  {(locations ?? []).map((loc) => (
                    <SelectItem key={loc.id} value={String(loc.id)}>
                      {loc.fullPath ?? loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>

        {/* Notes */}
        <SidebarFormField label={t('equipment.editor.notes')}>
          <Textarea {...register('notes')} placeholder={t('equipment.editor.notes')} rows={4} />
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
          {isPending ? t('common.loading') : t('equipment.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
