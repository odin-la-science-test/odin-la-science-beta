import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CorrectionRequestSchema = z.strictObject({
  text: z.string().min(1).max(10_000),
  language: z.string().max(10).optional(),
});

export class CorrectionRequestDto extends createZodDto(CorrectionRequestSchema) {}
