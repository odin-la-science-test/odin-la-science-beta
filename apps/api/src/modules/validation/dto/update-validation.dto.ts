import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateValidationSchema = z.strictObject({
  comments: z.string().optional(),
});

export class UpdateValidationDto extends createZodDto(UpdateValidationSchema) {}
