import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { EventColor, RecurrenceType } from '../../../common/enums';
import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). All fields optional
// (partial update); when title is provided it keeps the create invariant
// (.min(1)) so an update cannot blank a persisted event's title.
// Enums imported from common/enums (Prisma re-export) per CONVENTIONS.md §DTOs.
export const UpdateCalendarEventSchema = z.strictObject({
  title: z.string().min(1).max(500).optional().describe('Event title'),
  description: z.string().optional(),
  startAt: isoDateString.optional().describe('Start date/time'),
  endAt: isoDateString.optional().describe('End date/time'),
  allDay: z.boolean().optional(),
  location: z.string().max(500).optional(),
  color: z.enum(EventColor).optional(),
  recurrence: z.enum(RecurrenceType).optional(),
});

export class UpdateCalendarEventDto extends createZodDto(UpdateCalendarEventSchema) {}
