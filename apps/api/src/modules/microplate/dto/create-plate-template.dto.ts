import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Layout cell = a position plus the list of contents to recreate there.
// Experimental data (results) is intentionally excluded from templates.
export const TemplateContentSchema = z.strictObject({
  kind: z.string().min(1).max(100),
  label: z.string().min(1).max(255),
  color: z.string().max(9).optional(),
  concentration: z.number().optional(),
  volume: z.number().optional(),
});

export const TemplateCellSchema = z.strictObject({
  row: z.string().min(1).max(5),
  column: z.int(),
  contents: z.array(TemplateContentSchema).max(32),
});

export const CreatePlateTemplateSchema = z.strictObject({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  format: z.string().min(1).max(20),
  collectionId: z.int().optional(),
  // Either provide an explicit layout, or pass `fromPlateId` to snapshot a plate.
  layout: z.array(TemplateCellSchema).max(384).optional(),
  fromPlateId: z.int().optional(),
});

export class CreatePlateTemplateDto extends createZodDto(CreatePlateTemplateSchema) {}

export type TemplateCell = z.infer<typeof TemplateCellSchema>;
