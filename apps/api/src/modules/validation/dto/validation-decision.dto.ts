import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const ValidationDecisionSchema = z.strictObject({
  validatedBy: z.string().min(1).max(255).describe('Validator name'),
  comments: z.string().max(1000).optional(),
});

export class ValidationDecisionDto extends createZodDto(ValidationDecisionSchema) {}
