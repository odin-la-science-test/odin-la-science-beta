import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const InvestigateOosAlertSchema = z.strictObject({
  notes: z.string().max(2000).optional().describe('Investigation notes'),
});

export class InvestigateOosAlertDto extends createZodDto(InvestigateOosAlertSchema) {}
