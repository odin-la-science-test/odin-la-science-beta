import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const ResolveOosAlertSchema = z.strictObject({
  resolvedBy: z.string().min(1).max(255).describe('Name of the person responsible for resolution'),
  notes: z.string().max(2000).optional().describe('Resolution notes'),
});

export class ResolveOosAlertDto extends createZodDto(ResolveOosAlertSchema) {}
