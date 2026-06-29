import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateMilestoneSchema = z.strictObject({
  name: z.string().min(1).max(255),
  dueDate: isoDateString.optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
  description: z.string().optional(),
});

export class CreateMilestoneDto extends createZodDto(CreateMilestoneSchema) {}
