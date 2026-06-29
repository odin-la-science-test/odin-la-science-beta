import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// CELL COUNT FORM SCHEMA - Zod validation for the cell count form
// ═══════════════════════════════════════════════════════════════════════════

export const CHAMBER_TYPES = ['MALASSEZ', 'THOMA'] as const;
export type ChamberType = (typeof CHAMBER_TYPES)[number];

export const cellCountFormSchema = z.object({
  date: z.string().min(1, 'cellCount.validation.dateRequired'),
  sampleId: z.string().default(''),
  chamberType: z.enum(CHAMBER_TYPES).optional(),
  // Leucocytes
  totalWbc: z.coerce.number().min(0).or(z.literal('')).default(''),
  neutrophils: z.coerce.number().min(0).or(z.literal('')).default(''),
  eosinophils: z.coerce.number().min(0).or(z.literal('')).default(''),
  basophils: z.coerce.number().min(0).or(z.literal('')).default(''),
  monocytes: z.coerce.number().min(0).or(z.literal('')).default(''),
  lymphocytes: z.coerce.number().min(0).or(z.literal('')).default(''),
  // Red cells & platelets
  erythrocytes: z.coerce.number().min(0).or(z.literal('')).default(''),
  platelets: z.coerce.number().min(0).or(z.literal('')).default(''),
  // Bacteria
  bacteria: z.coerce.number().min(0).or(z.literal('')).default(''),
  // Parameters
  volume: z.coerce.number().min(0).or(z.literal('')).default(''),
  dilutionFactor: z.coerce.number().min(0).or(z.literal('')).default(''),
  // Anomalies & notes
  erythrocyteAnomalies: z.string().default(''),
  leukocyteAnomalies: z.string().default(''),
  notes: z.string().default(''),
});

export type CellCountFormData = z.infer<typeof cellCountFormSchema>;
