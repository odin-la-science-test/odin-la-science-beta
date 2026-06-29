import { z } from 'zod';

// ===============================================================================
// VALIDATION FORM SCHEMA - Zod validation for the quality validation form
// ===============================================================================

export const validationFormSchema = z.object({
  sourceModule: z.string().min(1, 'validation.validationSchema.sourceModuleRequired'),
  entityId: z.coerce.number().min(1, 'validation.validationSchema.entityIdRequired'),
  comments: z.string().default(''),
});

export type ValidationFormData = z.infer<typeof validationFormSchema>;
