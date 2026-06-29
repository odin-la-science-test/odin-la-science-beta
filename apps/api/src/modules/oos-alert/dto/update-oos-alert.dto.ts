import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateOosAlertSchema = z.strictObject({
  parameter: z.string().max(255).optional().describe('Out-of-specification parameter'),
  expectedMin: z.number().optional().describe('Expected minimum value'),
  expectedMax: z.number().optional().describe('Expected maximum value'),
  actualValue: z.number().optional().describe('Actual observed value'),
  investigationNotes: z.string().optional().describe('Investigation notes'),
});

export class UpdateOosAlertDto extends createZodDto(UpdateOosAlertSchema) {}
