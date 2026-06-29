import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateStorageLocationSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Location name'),
  type: z.string().min(1).max(50),
  parentLocationId: z.int().optional(),
  temperature: z.number().optional(),
  description: z.string().optional(),
});

export class CreateStorageLocationDto extends createZodDto(CreateStorageLocationSchema) {}
