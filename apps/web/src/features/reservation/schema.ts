import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION FORM SCHEMA - Zod validation for the reservation form
// ═══════════════════════════════════════════════════════════════════════════

export const reservationFormSchema = z
  .object({
    equipmentId: z.coerce.number().min(1, 'reservation.validation.equipmentRequired'),
    startDate: z.string().min(1, 'reservation.validation.startDateRequired'),
    endDate: z.string().min(1, 'reservation.validation.endDateRequired'),
    purpose: z.string().default(''),
    notes: z.string().default(''),
  })
  .superRefine((data, ctx) => {
    if (!data.startDate || !data.endDate) return;

    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    const now = new Date();

    if (start < now) {
      ctx.addIssue({
        code: 'custom',
        message: 'reservation.validation.startInFuture',
        path: ['startDate'],
      });
    }

    if (end <= start) {
      ctx.addIssue({
        code: 'custom',
        message: 'reservation.validation.startBeforeEnd',
        path: ['endDate'],
      });
    }
  });

export type ReservationFormData = z.infer<typeof reservationFormSchema>;
