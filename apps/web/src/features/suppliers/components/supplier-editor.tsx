import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateSupplier } from '../hooks';
import { type SupplierFormData, supplierFormSchema } from '../schema';
import type { Supplier } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIER EDITOR - Create a supplier
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface SupplierEditorProps {
  onSaved: (supplier: Supplier) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function SupplierEditor({ onSaved, onCancel, moduleKey }: Readonly<SupplierEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<SupplierFormData>({
    moduleKey,
    schema: supplierFormSchema,
    defaults: {
      name: '',
      siret: '',
      website: '',
      address: '',
      phone: '',
      email: '',
      paymentTerms: '',
      deliveryDelay: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createSupplier = useCreateSupplier();
  const isPending = createSupplier.isPending;

  const onSubmit = async (data: SupplierFormData) => {
    try {
      const payload = {
        name: data.name,
        siret: data.siret || undefined,
        website: data.website || undefined,
        address: data.address || undefined,
        phone: data.phone || undefined,
        email: data.email || undefined,
        paymentTerms: data.paymentTerms || undefined,
        deliveryDelay: data.deliveryDelay || undefined,
        notes: data.notes || undefined,
      };

      const result = await createSupplier.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('suppliers.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('suppliers.saveError'), variant: 'destructive' });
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
          label={t('suppliers.editor.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input {...register('name')} placeholder={t('suppliers.editor.name')} autoFocus />
        </SidebarFormField>

        {/* Email + Phone row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('suppliers.editor.email')}
            error={errors.email?.message ? t(errors.email.message) : undefined}
          >
            <Input {...register('email')} type="email" placeholder={t('suppliers.editor.email')} />
          </SidebarFormField>
          <SidebarFormField label={t('suppliers.editor.phone')}>
            <Input {...register('phone')} type="tel" placeholder={t('suppliers.editor.phone')} />
          </SidebarFormField>
        </div>

        {/* SIRET + Website row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('suppliers.editor.siret')}>
            <Input {...register('siret')} placeholder={t('suppliers.editor.siret')} />
          </SidebarFormField>
          <SidebarFormField label={t('suppliers.editor.website')}>
            <Input {...register('website')} placeholder={t('suppliers.editor.website')} />
          </SidebarFormField>
        </div>

        {/* Payment + Delivery row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('suppliers.editor.paymentTerms')}>
            <Input {...register('paymentTerms')} placeholder={t('suppliers.editor.paymentTerms')} />
          </SidebarFormField>
          <SidebarFormField label={t('suppliers.editor.deliveryDelay')}>
            <Input
              {...register('deliveryDelay')}
              placeholder={t('suppliers.editor.deliveryDelay')}
            />
          </SidebarFormField>
        </div>

        {/* Address */}
        <SidebarFormField label={t('suppliers.editor.address')}>
          <Textarea {...register('address')} placeholder={t('suppliers.editor.address')} rows={2} />
        </SidebarFormField>

        {/* Notes */}
        <SidebarFormField label={t('suppliers.editor.notes')}>
          <Textarea {...register('notes')} placeholder={t('suppliers.editor.notes')} rows={4} />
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
          {isPending ? t('common.loading') : t('suppliers.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
