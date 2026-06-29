import { MeetingStatus } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `status` is the Prisma
// `MeetingStatus` enum (kept imported from '@prisma/client').
export const UpdateMeetingSchema = z.strictObject({
  title: z.string().max(255).optional(),
  description: z.string().optional(),
  date: isoDateString.optional(),
  startTime: isoDateString.optional(),
  endTime: isoDateString.optional(),
  // `.int()` on numerics bound for Prisma `Int`/`int8` columns (#738); ids also
  // carry `.positive()` (fed to `BigInt(...)`).
  duration: z.int().nonnegative().optional(),
  location: z.string().max(255).optional(),
  organizerId: z.int().positive().optional(),
  participantIds: z.array(z.int().positive()).optional(),
  status: z.enum(MeetingStatus).optional(),
  notes: z.string().optional(),
  collectionId: z.int().positive().optional(),
});

export class UpdateMeetingDto extends createZodDto(UpdateMeetingSchema) {}
