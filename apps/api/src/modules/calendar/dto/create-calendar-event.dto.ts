import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { EventColor, RecurrenceType } from '../../../common/enums';
import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). Enums imported from
// common/enums (the Prisma re-export) per CONVENTIONS.md §DTOs — no local copy.
export const CreateCalendarEventSchema = z.strictObject({
  title: z.string().min(1).max(500).describe('Event title'),
  description: z.string().optional(),
  startAt: isoDateString.describe('Start date/time'),
  endAt: isoDateString.optional().describe('End date/time'),
  allDay: z.boolean().optional(),
  location: z.string().max(500).optional(),
  color: z.enum(EventColor).optional(),
  recurrence: z.enum(RecurrenceType).optional(),
});

export class CreateCalendarEventDto extends createZodDto(CreateCalendarEventSchema) {}
