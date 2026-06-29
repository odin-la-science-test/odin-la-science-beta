import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateExperimentSchema = z.strictObject({
  name: z.string().min(1).max(255),
  milestoneId: z.number().optional(),
  protocol: z.string().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
  kanbanStatus: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  assigneeId: z.number().optional(),
  startDate: isoDateString.optional(),
  endDate: isoDateString.optional(),
  notes: z.string().optional(),
});

export class CreateExperimentDto extends createZodDto(CreateExperimentSchema) {}
