import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateReservationSchema = z
  .strictObject({
    equipmentId: z.int(),
    startDate: isoDateString,
    endDate: isoDateString,
    purpose: z.string().max(500).optional(),
    notes: z.string().max(2000).optional(),
    collectionId: z.int().optional(),
  })
  // The slot must be chronological — endDate on or after startDate. Without this
  // a reversed range was silently persisted (201) and Prisma stored a negative
  // interval (#458).
  .refine((d) => new Date(d.endDate).getTime() >= new Date(d.startDate).getTime(), {
    message: 'endDate must be on or after startDate',
    path: ['endDate'],
  });

export class CreateReservationDto extends createZodDto(CreateReservationSchema) {}
