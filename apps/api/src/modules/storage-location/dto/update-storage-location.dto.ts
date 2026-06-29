import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateStorageLocationSchema = z.strictObject({
  name: z.string().max(255).optional(),
  type: z.string().max(50).optional(),
  parentLocationId: z.int().nullable().optional(),
  temperature: z.number().nullable().optional(),
  description: z.string().nullable().optional(),
});

export class UpdateStorageLocationDto extends createZodDto(UpdateStorageLocationSchema) {}
