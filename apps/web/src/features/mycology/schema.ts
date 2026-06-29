import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// FUNGUS FORM SCHEMA — Zod validation for the create-fungus form
//
// Mirrors contacts/schema.ts: the single required field (`species`) is validated,
// the optional user-editable scalars default to ''. Kept focused on the fields a
// user fills by hand; the richer array/metabolite fields are not part of the
// quick-create form.
// ═══════════════════════════════════════════════════════════════════════════

export const fungusFormSchema = z.object({
  species: z.string().min(1, { message: 'mycology.validation.speciesRequired' }),
  description: z.string().default(''),
  habitat: z.string().default(''),
  morphology: z.string().default(''),
  pathogenicity: z.string().default(''),
});

export type FungusFormData = z.infer<typeof fungusFormSchema>;
