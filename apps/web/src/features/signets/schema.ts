import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNET FORM SCHEMA — Validation Zod
// ═══════════════════════════════════════════════════════════════════════════

export const signetFormSchema = z.object({
  name: z.string().min(1, 'signets.validation.nameRequired'),
  description: z.string().default(''),
});

export type SignetFormData = z.infer<typeof signetFormSchema>;
