import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { SopStatus } from '../../../common/enums';
import { commaJoinedTags, isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTOs (migrated from class-validator).
export const UpdateStandardProcedureSchema = z.strictObject({
  title: z.string().max(500).optional(),
  version: z.string().max(20).optional(),
  content: z.string().optional(),
  category: z.string().max(100).optional(),
  effectiveDate: isoDateString.optional(),
  reviewDate: isoDateString.optional(),
  tags: commaJoinedTags.optional(),
  notes: z.string().optional(),
  collectionId: z.number().optional(),
});

export class UpdateStandardProcedureDto extends createZodDto(UpdateStandardProcedureSchema) {}

export const UpdateSopStatusSchema = z.strictObject({
  status: z.enum(SopStatus),
});

export class UpdateSopStatusDto extends createZodDto(UpdateSopStatusSchema) {}

export const ApproveSopSchema = z.strictObject({
  approvedBy: z.string().max(255),
});

export class ApproveSopDto extends createZodDto(ApproveSopSchema) {}
