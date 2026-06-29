import { z } from 'zod';

import { TICKET_CATEGORIES } from '@/api/generated/enum-values';

// ═══════════════════════════════════════════════════════════════════════════
// TICKET FORM SCHEMA — Zod validation for the support ticket form
// ═══════════════════════════════════════════════════════════════════════════

export const ticketFormSchema = z.object({
  subject: z.string().min(1, 'support.validation.subjectRequired'),
  description: z.string().min(1, 'support.validation.descriptionRequired'),
  category: z.enum(TICKET_CATEGORIES).default('QUESTION'),
});

export type TicketFormData = z.infer<typeof ticketFormSchema>;
