import { z } from 'zod';

import { WatchAlertDtoFrequency } from '@/api/generated/schemas';

// ═══════════════════════════════════════════════════════════════════════════
// BIBLIO WATCH FORM SCHEMAS — Validation Zod
// ═══════════════════════════════════════════════════════════════════════════

export const watchAlertFormSchema = z.object({
  name: z.string().min(1, 'biblioWatch.validation.nameRequired'),
  keywords: z.string().default(''),
  sources: z.string().default(''),
  frequency: z
    .enum(
      Object.values(WatchAlertDtoFrequency) as [
        WatchAlertDtoFrequency,
        ...WatchAlertDtoFrequency[],
      ],
    )
    .default('WEEKLY'),
});

export type WatchAlertFormData = z.infer<typeof watchAlertFormSchema>;
