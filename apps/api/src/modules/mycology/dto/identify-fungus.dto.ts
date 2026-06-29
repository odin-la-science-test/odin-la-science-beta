import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { FungusCategory, FungusType } from '../../../common/enums';

// CONVENTIONS.md §DTOs — do not redefine a local TS enum at the DTO; import the
// Prisma vocabulary from common/enums (single source of truth, no drift between
// the column and the request validation). Aliased to keep the historical DTO
// symbol names stable for existing imports.
export { FungusCategory as FungusCategoryDto, FungusType as FungusTypeDto };

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const IdentifyFungusSchema = z.strictObject({
  type: z.enum(FungusType).optional(),
  category: z.enum(FungusCategory).optional(),
  aerobic: z.boolean().optional(),
  dimorphic: z.boolean().optional(),
  encapsulated: z.boolean().optional(),
  melaninProducer: z.boolean().optional(),
});

export class IdentifyFungusDto extends createZodDto(IdentifyFungusSchema) {}
