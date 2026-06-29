import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `@IsDateString()` →
// isoDateString helper, `@IsNumber()` → z.number().
export const CreateCryoSampleSchema = z.strictObject({
  frozenAt: isoDateString.describe('Freezing date'),
  storageLocationId: z.number().optional(),
  frozenBy: z.string().max(255).optional(),
  cellCount: z.number().optional(),
  viability: z.number().optional(),
  notes: z.string().optional(),
});

export class CreateCryoSampleDto extends createZodDto(CreateCryoSampleSchema) {}
