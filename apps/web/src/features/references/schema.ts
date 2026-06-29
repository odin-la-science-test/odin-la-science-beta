import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCE FORM SCHEMA - Zod validation for the reference form
// ═══════════════════════════════════════════════════════════════════════════

export const referenceFormSchema = z.object({
  title: z.string().min(1, 'references.validation.titleRequired'),
  authors: z.string().default(''),
  journal: z.string().default(''),
  year: z.coerce.number().min(1800).max(2100).or(z.literal('')).default(''),
  doi: z.string().default(''),
  abstractText: z.string().default(''),
  type: z.string().default(''),
  tags: z.string().default(''),
  pdfUrl: z.string().default(''),
  notes: z.string().default(''),
});

export type ReferenceFormData = z.infer<typeof referenceFormSchema>;
