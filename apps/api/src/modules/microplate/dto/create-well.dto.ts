import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). `@IsInt()` → z.int(),
// `@IsNumber()` → z.number().
export const CreateWellSchema = z.strictObject({
  row: z.string().min(1).max(5).describe('Row (e.g. A, B)'),
  column: z.int().describe('Column (e.g. 1, 2)'),
  sampleType: z.string().max(100).optional(),
  sampleId: z.string().max(100).optional(),
  content: z.string().max(255).optional(),
  concentration: z.number().optional(),
  volume: z.number().optional(),
  viability: z.number().optional(),
  condition: z.string().max(255).optional(),
  notes: z.string().optional(),
});

export class CreateWellDto extends createZodDto(CreateWellSchema) {}
