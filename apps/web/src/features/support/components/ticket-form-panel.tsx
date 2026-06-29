import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { getApiErrorDetail } from '@/api/errors';
import { TICKET_CATEGORIES } from '@/api/generated/enum-values';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';
import { cn } from '@/lib/utils';

import { useCreateTicket } from '../hooks';
import { type TicketFormData, ticketFormSchema } from '../schema';
import type { SupportTicket } from '../types';
import { ticketCategoryLabel } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// TICKET FORM - Editor for creating support tickets
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface TicketFormProps {
  onSaved: (item: SupportTicket) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function TicketForm({ onSaved, onCancel, moduleKey }: Readonly<TicketFormProps>) {
  const { t } = useTranslation();
  const createTicket = useCreateTicket();

  const { form, clearDraft } = useDraftForm<TicketFormData>({
    moduleKey,
    schema: ticketFormSchema,
    defaults: { subject: '', description: '', category: 'QUESTION' },
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = form;

  const onSubmit = async (data: TicketFormData) => {
    try {
      const result = await createTicket.mutateAsync(data);
      clearDraft();
      toast({ title: t('support.created') });
      onSaved(result);
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('support.saveError'), variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <>
      <SidebarFormBody>
        <SidebarFormField
          label={t('support.subject')}
          error={errors.subject?.message ? t(errors.subject.message) : undefined}
        >
          <Input {...register('subject')} placeholder={t('support.subjectPlaceholder')} autoFocus />
        </SidebarFormField>

        <SidebarFormField label={t('support.category')}>
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <div className="flex flex-wrap gap-1.5">
                {TICKET_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => field.onChange(cat)}
                    className={cn(
                      'chip-base px-3 py-1.5 text-xs',
                      field.value === cat ? 'chip-active' : 'chip-inactive',
                    )}
                  >
                    {ticketCategoryLabel(cat, t)}
                  </button>
                ))}
              </div>
            )}
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('support.description')}
          error={errors.description?.message ? t(errors.description.message) : undefined}
        >
          <Textarea
            {...register('description')}
            placeholder={t('support.descriptionPlaceholder')}
            rows={8}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
          disabled={createTicket.isPending}
        >
          {t('support.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={createTicket.isPending}
          variant="accent"
        >
          {createTicket.isPending ? t('common.loading') : t('support.submit')}
        </Button>
      </SidebarFormActions>
    </>
  );
}
