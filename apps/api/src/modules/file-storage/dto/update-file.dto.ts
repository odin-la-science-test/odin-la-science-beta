import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateFileSchema = z.strictObject({
  name: z.string().max(255).optional(),
  path: z.string().max(500).optional(),
  description: z.string().optional(),
});

export class UpdateFileDto extends createZodDto(UpdateFileSchema) {}
