import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { SopStatus } from '../../../common/enums';
import { commaJoinedTags, isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `tags` reproduces the
// class-transformer @Transform (array -> comma-joined string) via z.preprocess.
export const CreateStandardProcedureSchema = z.strictObject({
  title: z.string().min(1).max(500).describe('Procedure title'),
  version: z.string().min(1).max(20).describe('Procedure version'),
  content: z.string().optional(),
  category: z.string().max(100).optional(),
  status: z.enum(SopStatus).optional(),
  effectiveDate: isoDateString.optional(),
  reviewDate: isoDateString.optional(),
  tags: commaJoinedTags.optional(),
  notes: z.string().optional(),
  collectionId: z.int().optional(),
});

export class CreateStandardProcedureDto extends createZodDto(CreateStandardProcedureSchema) {}
