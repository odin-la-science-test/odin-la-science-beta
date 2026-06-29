import { z } from 'zod';

// ===============================================================
// MICROPLATE FORM SCHEMAS - Validation Zod
// ===============================================================

export const microplateFormSchema = z.object({
  name: z.string().min(1, 'microplate.validation.nameRequired'),
  format: z.string().min(1, 'microplate.validation.formatRequired'),
  description: z.string().default(''),
});

export type MicroPlateFormData = z.infer<typeof microplateFormSchema>;

export const wellFormSchema = z.object({
  row: z.string().min(1, 'microplate.well.validation.rowRequired'),
  column: z.coerce.number().min(1, 'microplate.well.validation.columnRequired'),
  sampleType: z.string().default(''),
  sampleId: z.string().default(''),
  content: z.string().default(''),
  concentration: z.coerce.number().or(z.literal('')).default(''),
  volume: z.coerce.number().or(z.literal('')).default(''),
  viability: z.coerce.number().min(0).max(100).or(z.literal('')).default(''),
  condition: z.string().default(''),
  notes: z.string().default(''),
});

export type WellFormData = z.infer<typeof wellFormSchema>;
