import { MeetingStatus } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `status` is the Prisma
// `MeetingStatus` enum (kept imported from '@prisma/client').
export const CreateMeetingSchema = z.strictObject({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  date: isoDateString,
  startTime: isoDateString,
  endTime: isoDateString.optional(),
  // `.int()` on numerics bound for Prisma `Int`/`int8` columns (#738): a fractional
  // value reached either the `Int? duration` column (Prisma validation 500) or
  // `BigInt(collectionId)` (RangeError 500). Ids also carry `.positive()`.
  duration: z.int().nonnegative().optional(),
  location: z.string().max(255).optional(),
  participantIds: z.array(z.int().positive()).optional(),
  status: z.enum(MeetingStatus).optional(),
  notes: z.string().optional(),
  collectionId: z.int().positive().optional(),
});

export class CreateMeetingDto extends createZodDto(CreateMeetingSchema) {}
