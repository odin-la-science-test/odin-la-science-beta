import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). `strictObject`
// reproduces the production pipe's forbidNonWhitelisted.
export const CreateMicroPlateSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Microplate name'),
  format: z.string().min(1).max(20).describe('Format (e.g. 96, 384)'),
  description: z.string().optional(),
  collectionId: z.number().optional(),
});

export class CreateMicroPlateDto extends createZodDto(CreateMicroPlateSchema) {}
