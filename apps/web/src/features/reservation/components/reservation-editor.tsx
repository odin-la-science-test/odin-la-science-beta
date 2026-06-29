import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMyEquipment } from '@/features/equipment/hooks';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';
import { cn } from '@/lib/utils';

import { useCreateReservation, useMyReservations } from '../hooks';
import { type ReservationFormData, reservationFormSchema } from '../schema';
import type { Reservation } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION EDITOR - Create a reservation
// Displays available equipment from the equipment module
// ═══════════════════════════════════════════════════════════════════════════

interface ReservationEditorProps {
  onSaved: (item: Reservation) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function ReservationEditor({
  onSaved,
  onCancel,
  moduleKey,
}: Readonly<ReservationEditorProps>) {
  const { t } = useTranslation();
  const { data: equipmentList } = useMyEquipment();
  const { data: allReservations } = useMyReservations();

  const { form, clearDraft } = useDraftForm<ReservationFormData>({
    moduleKey,
    schema: reservationFormSchema,
    defaults: {
      equipmentId: 0,
      startDate: '',
      endDate: '',
      purpose: '',
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = form;

  const watchedStart = watch('startDate');
  const watchedEnd = watch('endDate');

  const isEquipmentBusy = (equipmentId: number): boolean => {
    if (!watchedStart || !watchedEnd) return false;
    const start = new Date(watchedStart);
    const end = new Date(watchedEnd);
    return (allReservations ?? []).some(
      (r) =>
        r.equipmentId === equipmentId &&
        r.status !== 'CANCELLED' &&
        new Date(r.startDate) < end &&
        new Date(r.endDate) > start,
    );
  };

  const watchedEquipmentId = watch('equipmentId');
  const hasConflict =
    !!watchedEquipmentId && !!watchedStart && !!watchedEnd
      ? isEquipmentBusy(Number(watchedEquipmentId))
      : false;

  const createReservation = useCreateReservation();
  const isPending = createReservation.isPending;

  const onSubmit = async (data: ReservationFormData) => {
    try {
      const payload = {
        equipmentId: data.equipmentId,
        startDate: new Date(data.startDate).toISOString(),
        endDate: new Date(data.endDate).toISOString(),
        purpose: data.purpose || undefined,
        notes: data.notes || undefined,
      };

      const result = await createReservation.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('reservation.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('reservation.saveError'),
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
        {/* Equipment selector */}
        <SidebarFormField
          label={t('reservation.editor.equipment')}
          error={errors.equipmentId?.message ? t(errors.equipmentId.message) : undefined}
        >
          <Controller
            name="equipmentId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : ''}
                onValueChange={(v) => field.onChange(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('reservation.editor.equipmentPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {(equipmentList ?? []).map((eq) => {
                    const busy = isEquipmentBusy(eq.id);
                    const hasDates = !!(watchedStart && watchedEnd);
                    const busyColor = busy ? 'bg-destructive' : 'bg-success';
                    const dotColor = hasDates ? busyColor : 'bg-muted-foreground/30';
                    return (
                      <SelectItem key={eq.id} value={String(eq.id)}>
                        <div className="flex w-full items-center gap-2">
                          <span className={cn('h-2 w-2 shrink-0 rounded-full', dotColor)} />
                          <span className="font-medium">{eq.name}</span>
                          {eq.fullPathNames && (
                            <span className="ml-1 text-xs text-muted-foreground">
                              — {eq.fullPathNames}
                            </span>
                          )}
                          {/* WCAG 1.4.1 — availability is conveyed by text too, not the
                            colour dot alone (only meaningful once a date range is set). */}
                          {hasDates && (
                            <span className="ml-auto pl-2 text-xs text-muted-foreground">
                              {busy
                                ? t('reservation.editor.busy')
                                : t('reservation.editor.available')}
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    );
                  })}
                  {!equipmentList?.length && (
                    <SelectItem value="__empty__" disabled>
                      {t('reservation.editor.noEquipment')}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>

        {watchedStart && watchedEnd && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-success" />
              {t('reservation.editor.available')}
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-destructive" />
              {t('reservation.editor.busy')}
            </span>
          </div>
        )}

        {/* Dates */}
        <SidebarFormField
          label={t('reservation.editor.startDate')}
          error={errors.startDate?.message ? t(errors.startDate.message) : undefined}
        >
          <Input {...register('startDate')} type="datetime-local" />
        </SidebarFormField>

        <SidebarFormField
          label={t('reservation.editor.endDate')}
          error={errors.endDate?.message ? t(errors.endDate.message) : undefined}
        >
          <Input {...register('endDate')} type="datetime-local" />
        </SidebarFormField>

        {/* Purpose */}
        <SidebarFormField label={t('reservation.editor.purpose')}>
          <Input {...register('purpose')} placeholder={t('reservation.editor.purpose')} />
        </SidebarFormField>

        {/* Notes */}
        <SidebarFormField label={t('reservation.editor.notes')}>
          <Textarea {...register('notes')} placeholder={t('reservation.editor.notes')} rows={3} />
        </SidebarFormField>
      </SidebarFormBody>

      {hasConflict && (
        <p className="px-1 text-xs text-destructive">
          {t('reservation.validation.equipmentConflict')}
        </p>
      )}

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending || hasConflict}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('reservation.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
