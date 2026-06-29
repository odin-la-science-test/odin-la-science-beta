import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `@IsDateString()` →
// isoDateString helper, `@IsNumber()` → z.number().
export const CreateMediumChangeSchema = z.strictObject({
  changedAt: isoDateString.describe('Medium change date'),
  mediumType: z.string().max(255).optional(),
  volume: z.number().optional(),
  performedBy: z.string().max(255).optional(),
  notes: z.string().optional(),
});

export class CreateMediumChangeDto extends createZodDto(CreateMediumChangeSchema) {}
