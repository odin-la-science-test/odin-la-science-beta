import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Users } from 'lucide-react';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import {
  useDeleteSupplier,
  useSupplierContacts,
  useSupplierDetail,
  useUpdateSupplier,
} from '../hooks';
import type { Supplier, UpdateSupplierRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIER DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface SupplierFormValues {
  name: string;
  siret: string;
  website: string;
  address: string;
  phone: string;
  email: string;
  paymentTerms: string;
  deliveryDelay: string;
  notes: string;
}

interface Props {
  item: Supplier;
  onClose: () => void;
  onEdit?: () => void;
}

export function SupplierDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useSupplierDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteSupplier();
  const updateMutation = useUpdateSupplier();
  const { data: contacts } = useSupplierContacts(item.id);

  const form = useForm<SupplierFormValues>({
    defaultValues: {
      name: item.name,
      siret: item.siret ?? '',
      website: item.website ?? '',
      address: item.address ?? '',
      phone: item.phone ?? '',
      email: item.email ?? '',
      paymentTerms: item.paymentTerms ?? '',
      deliveryDelay: item.deliveryDelay ?? '',
      notes: item.notes ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    SupplierFormValues,
    UpdateSupplierRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: {
      name: item.name,
      siret: item.siret ?? '',
      website: item.website ?? '',
      address: item.address ?? '',
      phone: item.phone ?? '',
      email: item.email ?? '',
      paymentTerms: item.paymentTerms ?? '',
      deliveryDelay: item.deliveryDelay ?? '',
      notes: item.notes ?? '',
    },
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('suppliers.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={item.name}
      subtitle={item.email ?? undefined}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('suppliers.detail.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('suppliers.editor.name')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('suppliers.detail.email')}
          registration={form.register('email')}
          onFieldBlur={() => handleFieldBlur('email')}
          placeholder={t('suppliers.editor.email')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('suppliers.detail.phone')}
          registration={form.register('phone')}
          onFieldBlur={() => handleFieldBlur('phone')}
          placeholder={t('suppliers.editor.phone')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('suppliers.detail.siret')}
          registration={form.register('siret')}
          onFieldBlur={() => handleFieldBlur('siret')}
          placeholder={t('suppliers.editor.siret')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('suppliers.detail.website')}
          registration={form.register('website')}
          onFieldBlur={() => handleFieldBlur('website')}
          placeholder={t('suppliers.editor.website')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('suppliers.detail.address')}
          registration={form.register('address')}
          onFieldBlur={() => handleFieldBlur('address')}
          placeholder={t('suppliers.editor.address')}
          rows={2}
        />

        <InlineText
          label={t('suppliers.detail.paymentTerms')}
          registration={form.register('paymentTerms')}
          onFieldBlur={() => handleFieldBlur('paymentTerms')}
          placeholder={t('suppliers.editor.paymentTerms')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('suppliers.detail.deliveryDelay')}
          registration={form.register('deliveryDelay')}
          onFieldBlur={() => handleFieldBlur('deliveryDelay')}
          placeholder={t('suppliers.editor.deliveryDelay')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('suppliers.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('suppliers.editor.notes')}
          rows={4}
        />

        {/* Contacts summary */}
        {contacts && contacts.length > 0 && (
          <DetailSection title={t('suppliers.detail.contacts')} icon={Users}>
            {contacts.map((c) => (
              <DetailRow key={c.id} label={c.name ?? c.email ?? '—'} value={c.role ?? '—'} />
            ))}
          </DetailSection>
        )}

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('suppliers.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('suppliers.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
