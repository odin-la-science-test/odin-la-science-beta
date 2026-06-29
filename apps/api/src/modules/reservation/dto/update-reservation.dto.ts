import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateReservationSchema = z.strictObject({
  equipmentId: z.int().optional(),
  startDate: isoDateString.optional(),
  endDate: isoDateString.optional(),
  purpose: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  collectionId: z.int().optional(),
});

export class UpdateReservationDto extends createZodDto(UpdateReservationSchema) {}
