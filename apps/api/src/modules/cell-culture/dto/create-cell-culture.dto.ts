import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { CultureStatus } from '../../../common/enums';
import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `@IsInt()` → z.int(),
// `@IsNumber()` → z.number(), `@IsDateString()` → isoDateString helper.
// Enum re-exported from common/enums (Prisma re-export, AgDR-0067) per
// CONVENTIONS.md §DTOs — no inline literal duplication of the Prisma vocabulary.
export const CreateCellCultureSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Culture name'),
  species: z.string().max(255).optional(),
  strain: z.string().max(255).optional(),
  status: z.enum(CultureStatus).optional(),
  passageNumber: z.int().min(0).optional(),
  origin: z.string().max(255).optional(),
  notes: z.string().optional(),
  confluencePercent: z.number().optional(),
  nextPassageDate: isoDateString.optional(),
  flaskCount: z.int().min(0).optional(),
  incubatorId: z.number().optional(),
  collectionId: z.number().optional(),
});

export class CreateCellCultureDto extends createZodDto(CreateCellCultureSchema) {}
