import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateValidationSchema = z.strictObject({
  sourceModule: z.string().min(1).max(50).describe('Source module'),
  entityId: z.number().describe('ID of the entity to validate'),
  submittedBy: z.string().min(1).max(255).describe('Submitted by'),
  comments: z.string().optional(),
});

export class CreateValidationDto extends createZodDto(CreateValidationSchema) {}
