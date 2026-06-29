import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). ArrayNotEmpty -> .min(1).
export const CreateWatchAlertSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Alert name'),
  keywords: z.array(z.string().min(1).max(255)).min(1).max(100).describe('Keywords'),
  sources: z.array(z.string().min(1).max(255)).max(100).optional(),
  frequency: z.enum(['DAILY', 'WEEKLY']).optional(),
  collectionId: z.int().optional(),
});

export class CreateWatchAlertDto extends createZodDto(CreateWatchAlertSchema) {}
