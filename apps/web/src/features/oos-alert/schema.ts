import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// OOS ALERT FORM SCHEMA - Zod validation for the OOS alert form
// ═══════════════════════════════════════════════════════════════════════════

export const oosAlertFormSchema = z.object({
  sourceModule: z.string().min(1, 'oosAlert.validation.sourceModuleRequired'),
  entityId: z.number({ error: 'oosAlert.validation.entityIdRequired' }),
  parameter: z.string().min(1, 'oosAlert.validation.parameterRequired'),
  expectedMin: z.number().optional(),
  expectedMax: z.number().optional(),
  actualValue: z.number({ error: 'oosAlert.validation.actualValueRequired' }),
  detectedAt: z.string().min(1, 'oosAlert.validation.detectedAtRequired'),
});

export type OosAlertFormData = z.infer<typeof oosAlertFormSchema>;
