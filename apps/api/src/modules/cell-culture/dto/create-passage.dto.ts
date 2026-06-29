import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `@IsInt()` → z.int(),
// `@IsDateString()` → isoDateString helper, `@IsNumber()` → z.number().
export const CreatePassageSchema = z.strictObject({
  // Optional: when omitted, the service auto-assigns the culture's next number.
  passageNumber: z.int().min(1).optional().describe('Passage number'),
  date: isoDateString.describe('Passage date'),
  mediumItemId: z.number().optional(),
  splitRatio: z.string().max(50).optional(),
  notes: z.string().optional(),
  performedBy: z.string().max(255).optional(),
});

export class CreatePassageDto extends createZodDto(CreatePassageSchema) {}
