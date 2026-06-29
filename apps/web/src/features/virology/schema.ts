import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// VIRAL STRAIN FORM SCHEMA — Zod validation for the create form
//
// Focused on the user-editable fields of CreateViralStrainDto (AgDR-0080):
// the required anchor (externalId), strain name and taxon id, plus the optional
// vector. The remaining optional array fields (hostRange, accessions…) are
// curated post-creation and stay out of the create form. `taxonId` is held as a
// text field (a positive-integer string) and parsed to a number in the payload,
// mirroring the all-strings form shape of the contacts editor.
// ═══════════════════════════════════════════════════════════════════════════

export const viralStrainFormSchema = z.object({
  externalId: z
    .string()
    .default('')
    .refine((v) => v.trim().length > 0, { message: 'virology.validation.externalIdRequired' }),
  name: z
    .string()
    .default('')
    .refine((v) => v.trim().length > 0, { message: 'virology.validation.nameRequired' }),
  taxonId: z
    .string()
    .default('')
    .refine((v) => /^\d+$/.test(v.trim()) && Number(v.trim()) > 0, {
      message: 'virology.validation.taxonIdRequired',
    }),
  vector: z.string().default(''),
});

export type ViralStrainFormData = z.infer<typeof viralStrainFormSchema>;
