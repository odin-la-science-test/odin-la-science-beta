import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// BACTERIUM FORM SCHEMA — Zod validation for the create-bacterium form
//
// Mirrors the user-editable scalar subset of CreateBacteriumDto (AgDR-0080):
// `species` is the only required field (contract @minLength 1); the rest are
// optional free-text that default to '' and are sent as `undefined` when blank.
// ═══════════════════════════════════════════════════════════════════════════

export const bacteriumFormSchema = z.object({
  species: z.string().trim().min(1, { message: 'bacteriology.validation.speciesRequired' }),
  strain: z.string().default(''),
  mlst: z.string().default(''),
  pathogenicity: z.string().default(''),
  habitat: z.string().default(''),
});

export type BacteriumFormData = z.infer<typeof bacteriumFormSchema>;
