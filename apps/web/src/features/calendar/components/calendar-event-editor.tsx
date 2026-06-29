import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { format, parseISO } from 'date-fns';
import { CalendarPlus } from 'lucide-react';

import { EVENT_COLORS } from '@/api/generated/enum-values';
import {
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
  SlidePanel,
} from '@/components/modules/shared';
import {
  Button,
  ConfirmActionDialog,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
} from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useWorkspaceStore } from '@/stores/workspace-store';

import { type CalendarEventFormData, calendarEventFormSchema } from '../schema';
import type { CalendarEvent } from '../types';
import { EVENT_COLOR_HEX, eventColorLabel } from '../types';

interface CalendarEventEditorProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (data: CalendarEventFormData) => void;
  readonly onDelete?: () => void;
  readonly defaultSlot?: { start: Date; end: Date };
  readonly event?: CalendarEvent;
  readonly loading?: boolean;
  readonly asPanel?: boolean;
}

const toLocalDT = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm");

export function CalendarEventEditor({
  open,
  onClose,
  onSubmit,
  onDelete,
  defaultSlot,
  event,
  loading,
  asPanel = false,
}: CalendarEventEditorProps) {
  const { t } = useTranslation();
  const layoutMode = useWorkspaceStore((s) => s.layoutMode);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const form = useForm<CalendarEventFormData>({
    resolver: zodResolver(calendarEventFormSchema),
    defaultValues: {
      title: '',
      description: '',
      startAt: '',
      endAt: '',
      allDay: false,
      location: '',
      color: 'BLUE',
      recurrence: 'NONE',
    },
  });
  const watchedColor = useWatch({ control: form.control, name: 'color' });

  useEffect(() => {
    if (!open) return;
    if (event) {
      form.reset({
        title: event.title,
        description: event.description ?? '',
        startAt: toLocalDT(parseISO(event.startAt)),
        endAt: event.endAt ? toLocalDT(parseISO(event.endAt)) : '',
        allDay: event.allDay,
        location: event.location ?? '',
        color: event.color,
        recurrence: event.recurrence,
      });
    } else if (defaultSlot) {
      form.reset({
        title: '',
        description: '',
        startAt: toLocalDT(defaultSlot.start),
        endAt: toLocalDT(defaultSlot.end),
        allDay: false,
        location: '',
        color: 'BLUE',
        recurrence: 'NONE',
      });
    }
  }, [open, event, defaultSlot, form]);

  const title = event ? t('calendar.editTitle') : t('calendar.createTitle');

  const formContent = (
    <form
      onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        <SidebarFormField
          label={t('calendar.titleLabel')}
          error={form.formState.errors.title?.message}
        >
          <Input
            {...form.register('title')}
            placeholder={t('calendar.titlePlaceholder')}
            autoFocus
          />
        </SidebarFormField>

        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField label={t('calendar.startAt')}>
            <Input type="datetime-local" {...form.register('startAt')} />
          </SidebarFormField>
          <SidebarFormField label={t('calendar.endAt')}>
            <Input type="datetime-local" {...form.register('endAt')} />
          </SidebarFormField>
        </div>

        <SidebarFormField label={t('calendar.description')}>
          <Textarea
            {...form.register('description')}
            placeholder={t('calendar.descriptionPlaceholder')}
            rows={3}
          />
        </SidebarFormField>

        <SidebarFormField label={t('calendar.location')}>
          <Input {...form.register('location')} placeholder={t('calendar.locationPlaceholder')} />
        </SidebarFormField>

        {/* Recurrence + all-day are NOT rendered by the bespoke month view yet
            (AgDR-0059): a WEEKLY event would still only appear on its start day, so
            exposing a recurrence picker would be a UX lie. The `recurrence` field
            stays at its NONE default (existing values are preserved on edit, not
            mutated); re-add the picker when the view expands recurrences — see the
            AgDR-0059 trip-wire. */}
        <SidebarFormField label={t('calendar.color')}>
          <Select value={watchedColor} onValueChange={(v) => v && form.setValue('color', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EVENT_COLORS.map((c) => (
                <SelectItem key={c} value={c}>
                  <span className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{ background: EVENT_COLOR_HEX[c] }}
                    />
                    {eventColorLabel(c, t)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        {onDelete && event && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mr-auto text-destructive"
            onClick={() => setConfirmDeleteOpen(true)}
            disabled={loading}
          >
            {t('calendar.delete')}
          </Button>
        )}
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          {t('calendar.cancel')}
        </Button>
        <Button type="submit" size="sm" disabled={loading} variant="accent">
          {event ? t('calendar.save') : t('calendar.create')}
        </Button>
      </SidebarFormActions>

      <ConfirmActionDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={t('common.deleteConfirmTitle')}
        description={t('common.deleteConfirmDescription')}
        confirmLabel={t('calendar.delete')}
        destructive
        onConfirm={() => onDelete?.()}
      />
    </form>
  );

  if (asPanel) {
    // SidebarFormBody (scroll) + SidebarFormActions (pinned footer) handle the
    // height-bounded, overflow-hidden panel slot the way every other sidebar editor does.
    return open ? formContent : null;
  }

  if (layoutMode === 'classic') {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-lg overflow-hidden p-0">
          <DialogHeader className="px-6 pt-6 pb-0">
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="flex max-h-[80vh] flex-col">{formContent}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <SlidePanel isOpen={open} onClose={onClose} title={title} icon={CalendarPlus} showOverlay>
      {formContent}
    </SlidePanel>
  );
}
