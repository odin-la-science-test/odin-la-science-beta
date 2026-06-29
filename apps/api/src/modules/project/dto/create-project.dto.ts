import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). Nested members migrated to
// their own schema/class; parent references the SCHEMA inside z.array.
export const InitialMemberSchema = z.strictObject({
  userId: z.number(),
  role: z.enum(['OWNER', 'LEAD', 'CONTRIBUTOR', 'OBSERVER']).optional(),
});

export class InitialMemberDto extends createZodDto(InitialMemberSchema) {}

export const CreateProjectSchema = z.strictObject({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
  startDate: isoDateString.optional(),
  endDate: isoDateString.optional(),
  collectionId: z.number().optional(),
  initialMembers: z.array(InitialMemberSchema).optional(),
});

export class CreateProjectDto extends createZodDto(CreateProjectSchema) {}
