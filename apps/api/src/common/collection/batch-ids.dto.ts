import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-LOCAL-0032 / AgDR-0225 — the shared bulk-operation DTO for every
// `kind:'product'` collection module. Replaces the per-module
// `BatchDelete<Entity>Dto` copies (AgDR-0065 — Zod DTO).
export const BatchIdsSchema = z.strictObject({
  ids: z.array(z.int()).min(1).max(100).describe('IDs to operate on in bulk (1–100)'),
});

export class BatchIdsDto extends createZodDto(BatchIdsSchema) {}
