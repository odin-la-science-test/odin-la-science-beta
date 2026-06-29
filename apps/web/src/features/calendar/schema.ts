import { z } from 'zod';

import { EVENT_COLORS, RECURRENCE_TYPES } from '@/api/generated/enum-values';

// ═══════════════════════════════════════════════════════════════════════════
// CALENDAR FORM SCHEMA — Zod validation for the event form
// Default values are managed in the form's defaultValues
// ═══════════════════════════════════════════════════════════════════════════

export const calendarEventFormSchema = z.object({
  title: z.string().min(1, 'calendar.validation.titleRequired').max(500),
  description: z.string().optional(),
  startAt: z.string().min(1, 'calendar.validation.startRequired'),
  endAt: z.string().optional(),
  allDay: z.boolean(),
  location: z.string().max(500).optional(),
  color: z.enum(EVENT_COLORS),
  recurrence: z.enum(RECURRENCE_TYPES),
});

export type CalendarEventFormData = z.infer<typeof calendarEventFormSchema>;
