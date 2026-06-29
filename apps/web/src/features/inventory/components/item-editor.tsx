import { Controller } from 'react-hook-form';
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
import { useMyLocations } from '@/features/storage/hooks';
import { useMySuppliers } from '@/features/suppliers/hooks';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateItem } from '../hooks';
import { type InventoryItemFormData, inventoryItemFormSchema } from '../schema';
import type { InventoryItem } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ITEM EDITOR - Create an inventory item
// Supplier and location linked to the corresponding modules
// ═══════════════════════════════════════════════════════════════════════════

interface ItemEditorProps {
  onSaved: (item: InventoryItem) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function ItemEditor({ onSaved, onCancel, moduleKey }: Readonly<ItemEditorProps>) {
  const { t } = useTranslation();
  const { data: suppliers } = useMySuppliers();
  const { data: locations } = useMyLocations();

  const { form, clearDraft } = useDraftForm<InventoryItemFormData>({
    moduleKey,
    schema: inventoryItemFormSchema,
    defaults: {
      name: '',
      type: 'REAGENT',
      quantity: 0,
      unit: '',
      minQuantity: '',
      lotNumber: '',
      supplier: '',
      expirationDate: '',
      storageLocationId: '',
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

  const createItem = useCreateItem();
  const isPending = createItem.isPending;

  const onSubmit = async (data: InventoryItemFormData) => {
    try {
      const payload = {
        name: data.name,
        type: data.type,
        quantity: data.quantity,
        unit: data.unit || undefined,
        minQuantity: data.minQuantity !== '' ? Number(data.minQuantity) : undefined,
        lotNumber: data.lotNumber || undefined,
        supplier: data.supplier || undefined,
        expirationDate: data.expirationDate || undefined,
        storageLocationId:
          data.storageLocationId !== '' ? Number(data.storageLocationId) : undefined,
        notes: data.notes || undefined,
      };

      const result = await createItem.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('inventory.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('inventory.saveError'), variant: 'destructive' });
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
          label={t('inventory.editor.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input {...register('name')} placeholder={t('inventory.editor.name')} autoFocus />
        </SidebarFormField>

        {/* Type */}
        <SidebarFormField label={t('inventory.editor.type')}>
          <LabelSelect
            module="inventory"
            category="ITEM_TYPE"
            value={watch('type') || null}
            onChange={(v) => setValue('type', v)}
          />
        </SidebarFormField>

        {/* Quantity + Unit row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('inventory.editor.quantity')}
            error={errors.quantity?.message ? t(errors.quantity.message) : undefined}
          >
            <Input
              {...register('quantity', { valueAsNumber: true })}
              type="number"
              min={0}
              placeholder="0"
            />
          </SidebarFormField>
          <SidebarFormField label={t('inventory.editor.unit')}>
            <LabelSelect
              module="inventory"
              category="UNIT"
              value={watch('unit') || null}
              onChange={(v) => setValue('unit', v)}
            />
          </SidebarFormField>
        </div>

        {/* Min quantity */}
        <SidebarFormField label={t('inventory.editor.minQuantity')}>
          <Input
            {...register('minQuantity')}
            type="number"
            min={0}
            placeholder={t('inventory.editor.minQuantity')}
          />
        </SidebarFormField>

        {/* Lot number */}
        <SidebarFormField label={t('inventory.editor.lotNumber')}>
          <Input {...register('lotNumber')} placeholder={t('inventory.editor.lotNumber')} />
        </SidebarFormField>

        {/* Supplier — selector linked to the suppliers module */}
        <SidebarFormField label={t('inventory.editor.supplier')}>
          <Controller
            name="supplier"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value || ''}
                onValueChange={(v) => field.onChange(v === '__none__' ? '' : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('inventory.editor.supplierPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('inventory.editor.noSupplier')}</SelectItem>
                  {(suppliers ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.name}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>

        {/* Expiration date */}
        <SidebarFormField label={t('inventory.editor.expirationDate')}>
          <Input {...register('expirationDate')} type="date" />
        </SidebarFormField>

        {/* Location — selector linked to the storage module */}
        <SidebarFormField label={t('inventory.editor.location')}>
          <Controller
            name="storageLocationId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : ''}
                onValueChange={(v) => field.onChange(v === '__none__' ? '' : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('inventory.editor.locationPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t('inventory.editor.noLocation')}</SelectItem>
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
        <SidebarFormField label={t('inventory.editor.notes')}>
          <Textarea {...register('notes')} placeholder={t('inventory.editor.notes')} rows={4} />
        </SidebarFormField>
      </SidebarFormBody>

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
          {isPending ? t('common.loading') : t('inventory.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
