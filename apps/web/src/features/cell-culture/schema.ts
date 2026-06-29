import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// CELL CULTURE FORM SCHEMAS — Validation Zod
// ═══════════════════════════════════════════════════════════════════════════

export const cultureFormSchema = z.object({
  name: z.string().min(1, 'cellCulture.validation.nameRequired'),
  species: z.string().default(''),
  strain: z.string().default(''),
  status: z.string().default('ACTIVE'),
  origin: z.string().default(''),
  notes: z.string().default(''),
  confluencePercent: z.coerce.number().min(0).max(100).or(z.literal('')).default(''),
  nextPassageDate: z.string().default(''),
  flaskCount: z.coerce.number().int().min(0).or(z.literal('')).default(''),
});

export const mediumChangeFormSchema = z.object({
  changedAt: z.string().min(1, 'cellCulture.mediumChange.validation.dateRequired'),
  mediumType: z.string().default(''),
  volume: z.coerce.number().min(0).or(z.literal('')).default(''),
  performedBy: z.string().default(''),
  notes: z.string().default(''),
});

export type MediumChangeFormData = z.infer<typeof mediumChangeFormSchema>;

export type CultureFormData = z.infer<typeof cultureFormSchema>;

export const passageFormSchema = z.object({
  date: z.string().min(1, 'cellCulture.passage.validation.dateRequired'),
  splitRatio: z.string().default(''),
  notes: z.string().default(''),
});

export type PassageFormData = z.infer<typeof passageFormSchema>;

export const cryoFormSchema = z.object({
  frozenAt: z.string().min(1, 'cellCulture.cryo.validation.dateRequired'),
  cellCount: z.string().default(''),
  viability: z.string().default(''),
  notes: z.string().default(''),
});

export type CryoFormData = z.infer<typeof cryoFormSchema>;
