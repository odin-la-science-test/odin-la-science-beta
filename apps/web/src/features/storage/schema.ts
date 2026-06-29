import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE FORM SCHEMA - Zod validation for the storage location form
// ═══════════════════════════════════════════════════════════════════════════

export const storageLocationFormSchema = z.object({
  name: z.string().min(1, 'storage.validation.nameRequired'),
  type: z.string().min(1, 'storage.validation.typeRequired'),
  parentLocationId: z.coerce.number().or(z.literal('')).default(''),
  temperature: z.coerce.number().or(z.literal('')).default(''),
  description: z.string().default(''),
});

export type StorageLocationFormData = z.infer<typeof storageLocationFormSchema>;
