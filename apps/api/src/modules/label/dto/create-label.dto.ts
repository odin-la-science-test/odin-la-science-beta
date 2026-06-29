import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
// AgDR-0204 §Composition: labels use `z.string().min(1)` (an empty-string label
// renders as a blank chip). color is constrained to a #RGB / #RRGGBB hex string
// rather than any 20-char value, matching its documented contract.
export const CreateLabelSchema = z.strictObject({
  value: z.string().min(1).max(255).describe('Label value'),
  color: z
    .string()
    .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Must be a hex color')
    .optional()
    .describe('Hex color (e.g. #FF0000)'),
});

export class CreateLabelDto extends createZodDto(CreateLabelSchema) {}
