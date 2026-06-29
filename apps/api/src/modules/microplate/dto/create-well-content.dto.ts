import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// A single element placed in a well (AgDR-0065 Zod DTO). A well may hold many of
// these; the grid blends their `color`s additively.
export const CreateWellContentSchema = z.strictObject({
  kind: z.string().min(1).max(100).describe('Category, e.g. sample / reagent / control'),
  label: z.string().min(1).max(255).describe('Display name of the element'),
  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, 'Expected hex color #RRGGBB or #RRGGBBAA')
    .optional(),
  concentration: z.number().optional(),
  volume: z.number().optional(),
  notes: z.string().optional(),
});

export class CreateWellContentDto extends createZodDto(CreateWellContentSchema) {}
