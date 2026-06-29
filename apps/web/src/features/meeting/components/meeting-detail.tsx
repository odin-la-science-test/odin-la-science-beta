import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Users } from 'lucide-react';

import {
  Badge,
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { formatTime, STATUS_BADGE_VARIANT } from '../config';
import { useDeleteMeeting, useMeetingDetail, useUpdateMeeting } from '../hooks';
import type { Meeting, UpdateMeetingRequest } from '../types';
import { getMeetingStatusLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MEETING DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface MeetingFormValues {
  title: string;
  description: string;
  location: string;
  notes: string;
}

interface Props {
  item: Meeting;
  onClose: () => void;
  onEdit?: () => void;
}

export function MeetingDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useMeetingDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteMeeting();
  const updateMutation = useUpdateMeeting();

  const form = useForm<MeetingFormValues>({
    defaultValues: {
      title: item.title,
      description: item.description ?? '',
      location: item.location ?? '',
      notes: item.notes ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    MeetingFormValues,
    UpdateMeetingRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: {
      title: item.title,
      description: item.description ?? '',
      location: item.location ?? '',
      notes: item.notes ?? '',
    },
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('meeting.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={item.title}
      subtitle={item.location ?? undefined}
      badge={
        <Badge variant={STATUS_BADGE_VARIANT[item.status]} size="sm">
          {t(getMeetingStatusLabelKey(item.status))}
        </Badge>
      }
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        {/* Editable fields */}
        <InlineText
          label={t('meeting.detail.title')}
          registration={form.register('title')}
          onFieldBlur={() => handleFieldBlur('title')}
          placeholder={t('meeting.editor.title')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('meeting.detail.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('meeting.editor.description')}
          rows={3}
        />

        {/* Date & time section */}
        <DetailSection title={t('meeting.detail.schedule')} icon={Clock}>
          <DetailRow
            label={t('meeting.detail.date')}
            value={new Date(item.date).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}
          />
          <DetailRow label={t('meeting.detail.startTime')} value={formatTime(item.startTime)} />
          {item.endTime && (
            <DetailRow label={t('meeting.detail.endTime')} value={formatTime(item.endTime)} />
          )}
          {item.duration != null && (
            <DetailRow label={t('meeting.detail.duration')} value={`${item.duration} min`} />
          )}
        </DetailSection>

        <InlineText
          label={t('meeting.detail.location')}
          registration={form.register('location')}
          onFieldBlur={() => handleFieldBlur('location')}
          placeholder={t('meeting.editor.location')}
          saveStatus={saveStatus}
        />

        {/* Organizer */}
        {item.organizerName && (
          <DetailSection title={t('meeting.detail.organizer')}>
            <DetailRow label={t('meeting.detail.organizer')} value={item.organizerName} />
          </DetailSection>
        )}

        {/* Participants */}
        {item.participantNames.length > 0 && (
          <DetailSection title={t('meeting.detail.participants')} icon={Users}>
            {item.participantNames.map((name, idx) => (
              <DetailRow key={`participant-${idx}`} label={`#${idx + 1}`} value={name} />
            ))}
          </DetailSection>
        )}

        {/* Notes */}
        <InlineTextarea
          label={t('meeting.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('meeting.editor.notes')}
          rows={4}
        />

        {/* Metadata */}
        <DetailSection title={t('meeting.detail.info')} icon={Clock}>
          <DetailRow label={t('meeting.detail.createdAt')} value={formatDateTime(item.createdAt)} />
          <DetailRow label={t('meeting.detail.updatedAt')} value={formatDateTime(item.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
