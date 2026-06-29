import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateOosAlertSchema = z.strictObject({
  sourceModule: z.string().min(1).max(50).describe('Source module'),
  entityId: z.int().describe('ID of the concerned entity'),
  parameter: z.string().min(1).max(255).describe('Out-of-specification parameter'),
  expectedMin: z.number().optional().describe('Expected minimum value'),
  expectedMax: z.number().optional().describe('Expected maximum value'),
  actualValue: z.number().describe('Actual observed value'),
  detectedAt: isoDateString.describe('Detection date'),
  investigationNotes: z.string().optional().describe('Investigation notes'),
});

export class CreateOosAlertDto extends createZodDto(CreateOosAlertSchema) {}
