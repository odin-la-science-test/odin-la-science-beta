import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateContact } from '../hooks';
import { type ContactFormData, contactFormSchema } from '../schema';
import type { Contact } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// CONTACT EDITOR - Create a contact
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface ContactEditorProps {
  onSaved: (contact: Contact) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function ContactEditor({ onSaved, onCancel, moduleKey }: Readonly<ContactEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ContactFormData>({
    moduleKey,
    schema: contactFormSchema,
    defaults: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      organization: '',
      jobTitle: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createContact = useCreateContact();
  const isPending = createContact.isPending;

  const onSubmit = async (data: ContactFormData) => {
    try {
      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email || undefined,
        phone: data.phone || undefined,
        organization: data.organization || undefined,
        jobTitle: data.jobTitle || undefined,
        notes: data.notes || undefined,
      };

      const result = await createContact.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('contacts.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('contacts.saveError'), variant: 'destructive' });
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
        {/* Name row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('contacts.firstName')}
            error={errors.firstName?.message ? t(errors.firstName.message) : undefined}
          >
            <Input
              {...register('firstName')}
              placeholder={t('contacts.firstNamePlaceholder')}
              autoFocus
            />
          </SidebarFormField>
          <SidebarFormField label={t('contacts.lastName')}>
            <Input {...register('lastName')} placeholder={t('contacts.lastNamePlaceholder')} />
          </SidebarFormField>
        </div>

        {/* Email */}
        <SidebarFormField
          label={t('contacts.email')}
          error={errors.email?.message ? t(errors.email.message) : undefined}
        >
          <Input {...register('email')} type="email" placeholder={t('contacts.emailPlaceholder')} />
        </SidebarFormField>

        {/* Phone */}
        <SidebarFormField label={t('contacts.phone')}>
          <Input {...register('phone')} type="tel" placeholder={t('contacts.phonePlaceholder')} />
        </SidebarFormField>

        {/* Organization + Job title row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('contacts.organization')}>
            <Input
              {...register('organization')}
              placeholder={t('contacts.organizationPlaceholder')}
            />
          </SidebarFormField>
          <SidebarFormField label={t('contacts.jobTitle')}>
            <Input {...register('jobTitle')} placeholder={t('contacts.jobTitlePlaceholder')} />
          </SidebarFormField>
        </div>

        {/* Notes */}
        <SidebarFormField label={t('contacts.notes')}>
          <Textarea {...register('notes')} placeholder={t('contacts.notesPlaceholder')} rows={4} />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('contacts.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('contacts.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
