import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// A free-form result recorded against a well (AgDR-0065 Zod DTO).
export const CreateWellResultSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Result name, e.g. OD600'),
  value: z.string().min(1).max(255).describe('Measured value (numeric or text)'),
  unit: z.string().max(50).optional(),
});

export class CreateWellResultDto extends createZodDto(CreateWellResultSchema) {}
