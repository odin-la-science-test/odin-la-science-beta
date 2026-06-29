import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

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

import { useContactDetail, useDeleteContact, useUpdateContact } from '../hooks';
import type { Contact, UpdateContactRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// CONTACT DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface ContactFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  organization: string;
  jobTitle: string;
  notes: string;
}

interface ContactDetailPanelProps {
  contact: Contact;
  onClose: () => void;
  onEdit?: () => void;
}

export function ContactDetailPanel({
  contact: initialContact,
  onClose,
}: Readonly<ContactDetailPanelProps>) {
  // Get fresh data from React Query cache (refreshes after undo/redo invalidation)
  const { data: freshContact } = useContactDetail(initialContact.id);
  const contact = freshContact ?? initialContact;

  const { t } = useTranslation();
  const deleteMutation = useDeleteContact();
  const updateMutation = useUpdateContact();

  const entityValues: ContactFormValues = {
    firstName: contact.firstName ?? '',
    lastName: contact.lastName ?? '',
    email: contact.email ?? '',
    phone: contact.phone ?? '',
    organization: contact.organization ?? '',
    jobTitle: contact.jobTitle ?? '',
    notes: contact.notes ?? '',
  };

  const form = useForm<ContactFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ContactFormValues,
    UpdateContactRequest
  >({
    form,
    updateMutation,
    entityId: contact.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(contact.id);
    toast({ title: t('contacts.deleted') });
    onClose();
  };

  const name =
    ([contact.firstName, contact.lastName].filter(Boolean).join(' ') || contact.email) ?? '—';
  const subtitle = contact.jobTitle ?? contact.organization ?? undefined;

  return (
    <DetailPanelContent
      title={name}
      subtitle={subtitle}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        {/* Editable fields */}
        <InlineText
          label={t('contacts.firstName')}
          registration={form.register('firstName')}
          onFieldBlur={() => handleFieldBlur('firstName')}
          placeholder={t('contacts.firstNamePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('contacts.lastName')}
          registration={form.register('lastName')}
          onFieldBlur={() => handleFieldBlur('lastName')}
          placeholder={t('contacts.lastNamePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('contacts.email')}
          registration={form.register('email')}
          onFieldBlur={() => handleFieldBlur('email')}
          placeholder={t('contacts.emailPlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('contacts.phone')}
          registration={form.register('phone')}
          onFieldBlur={() => handleFieldBlur('phone')}
          placeholder={t('contacts.phonePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('contacts.organization')}
          registration={form.register('organization')}
          onFieldBlur={() => handleFieldBlur('organization')}
          placeholder={t('contacts.organizationPlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineText
          label={t('contacts.jobTitle')}
          registration={form.register('jobTitle')}
          onFieldBlur={() => handleFieldBlur('jobTitle')}
          placeholder={t('contacts.jobTitlePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('contacts.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('contacts.notesPlaceholder')}
          rows={4}
        />

        {/* Read-only metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow label={t('contacts.createdAt')} value={formatDateTime(contact.createdAt)} />
          <DetailRow label={t('contacts.updatedAt')} value={formatDateTime(contact.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
