import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateMeeting } from '../hooks';
import { type MeetingFormData, meetingFormSchema } from '../schema';
import type { Meeting } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MEETING EDITOR - Create a meeting
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface MeetingEditorProps {
  onSaved: (item: Meeting) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function MeetingEditor({ onSaved, onCancel, moduleKey }: Readonly<MeetingEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<MeetingFormData>({
    moduleKey,
    schema: meetingFormSchema,
    defaults: {
      title: '',
      description: '',
      date: '',
      startTime: '',
      endTime: '',
      duration: '',
      location: '',
      participantIds: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  const createMeeting = useCreateMeeting();
  const isPending = createMeeting.isPending;

  const onSubmit = async (data: MeetingFormData) => {
    try {
      // Parse participantIds from comma-separated string
      const parsedParticipantIds = data.participantIds
        ? data.participantIds
            .split(',')
            .map((s) => Number(s.trim()))
            .filter((n) => !isNaN(n) && n > 0)
        : undefined;

      const startDateTime = `${data.date}T${data.startTime}`;
      const payload = {
        title: data.title,
        description: data.description || undefined,
        date: data.date,
        startTime: new Date(startDateTime).toISOString(),
        endTime: data.endTime ? new Date(`${data.date}T${data.endTime}`).toISOString() : undefined,
        duration: data.duration !== '' ? Number(data.duration) : undefined,
        location: data.location || undefined,
        participantIds: parsedParticipantIds,
        notes: data.notes || undefined,
      };

      const result = await createMeeting.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('meeting.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('meeting.saveError'),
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
        {/* Title */}
        <SidebarFormField
          label={t('meeting.editor.title')}
          error={errors.title?.message ? t(errors.title.message) : undefined}
        >
          <Input {...register('title')} placeholder={t('meeting.editor.title')} autoFocus />
        </SidebarFormField>

        {/* Description */}
        <SidebarFormField label={t('meeting.editor.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('meeting.editor.description')}
            rows={2}
          />
        </SidebarFormField>

        {/* Date */}
        <SidebarFormField
          label={t('meeting.editor.date')}
          error={errors.date?.message ? t(errors.date.message) : undefined}
        >
          <Input {...register('date')} type="date" />
        </SidebarFormField>

        {/* Start / End time row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('meeting.editor.startTime')}
            error={errors.startTime?.message ? t(errors.startTime.message) : undefined}
          >
            <Input {...register('startTime')} type="time" />
          </SidebarFormField>
          <SidebarFormField label={t('meeting.editor.endTime')}>
            <Input {...register('endTime')} type="time" />
          </SidebarFormField>
        </div>

        {/* Duration + Location row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('meeting.editor.duration')}>
            <Input {...register('duration')} type="number" min={0} placeholder="60" />
          </SidebarFormField>
          <SidebarFormField label={t('meeting.editor.location')}>
            <Input {...register('location')} placeholder={t('meeting.editor.location')} />
          </SidebarFormField>
        </div>

        {/* Participant IDs (comma-separated for MVP) */}
        <SidebarFormField label={t('meeting.editor.participants')}>
          <Input
            {...register('participantIds')}
            placeholder={t('meeting.editor.participantsPlaceholder')}
          />
        </SidebarFormField>

        {/* Notes */}
        <SidebarFormField label={t('meeting.editor.notes')}>
          <Textarea {...register('notes')} placeholder={t('meeting.editor.notes')} rows={4} />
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
          {isPending ? t('common.loading') : t('meeting.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
