import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { BacterialMorphology, GramStatus, HemolysisType } from '../../../common/enums';

// AgDR-0065 — Zod DTO (migrated from class-validator). Enums re-exported from
// common/enums (Prisma re-export, AgDR-0067) per CONVENTIONS.md §DTOs — no local
// TypeScript enum duplication of the Prisma vocabulary.
export const IdentifyBacteriumSchema = z.strictObject({
  catalase: z.boolean().optional(),
  oxydase: z.boolean().optional(),
  coagulase: z.boolean().optional(),
  lactose: z.boolean().optional(),
  indole: z.boolean().optional(),
  mannitol: z.boolean().optional(),
  mobilite: z.boolean().optional(),
  gram: z.enum(GramStatus).optional(),
  morpho: z.enum(BacterialMorphology).optional(),
  hemolyse: z.enum(HemolysisType).optional(),
});

export class IdentifyBacteriumDto extends createZodDto(IdentifyBacteriumSchema) {}
