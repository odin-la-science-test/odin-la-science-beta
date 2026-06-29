import { z } from 'zod';

import { SOP_STATUSES } from '@/api/generated/enum-values';

// ═══════════════════════════════════════════════════════════════════════════
// SOP FORM SCHEMA - Zod validation for the procedure form
// ═══════════════════════════════════════════════════════════════════════════

export const sopFormSchema = z.object({
  title: z.string().min(1, 'sop.validation.titleRequired'),
  version: z.string().min(1, 'sop.validation.versionRequired'),
  content: z.string().default(''),
  category: z.string().default(''),
  status: z.enum(SOP_STATUSES).default('DRAFT'),
  approvedBy: z.string().default(''),
  approvedAt: z.string().default(''),
  effectiveDate: z.string().default(''),
  reviewDate: z.string().default(''),
  tags: z.string().default(''),
  notes: z.string().default(''),
});

export type SopFormData = z.infer<typeof sopFormSchema>;
