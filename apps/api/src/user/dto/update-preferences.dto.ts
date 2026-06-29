import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). lastModified is accepted
// for client compatibility but ignored server-side; version drives optimistic locking.
export const UpdatePreferencesSchema = z.strictObject({
  // OWASP ASVS V5.1.x positive input validation (AgDR-0131): cap the serialized blob so a
  // multi-MB body is rejected at the DTO layer, not only by the Express body limit. 10 KB
  // is comfortably above any legitimate UI-preferences payload.
  preferencesJson: z.string().min(1).max(10_000).describe('Preferences serialized as JSON'),
  lastModified: z.string().optional(),
  version: z.int().min(0),
});

export class UpdatePreferencesDto extends createZodDto(UpdatePreferencesSchema) {}
