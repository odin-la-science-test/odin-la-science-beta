import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { entityTypeSchema } from '../../module-access/entity-vocabulary';

// AgDR-0065 — Zod DTO for the per-user CanvasLayout upsert (AgDR-0232 §5 /
// AgDR-LOCAL-0037 §3). This is the caller's own VIEW STATE (where *this user*
// placed *this node* on *this canvas*) — userId-scoped, no ownership check
// needed, because node coordinates are not part of any record (analogous to a
// window position). The unique key is (userId, canvasKey, entityType, entityId).
export const UpsertCanvasLayoutSchema = z.strictObject({
  canvasKey: z
    .string()
    .min(1)
    .max(255)
    .describe('Which canvas (collection / saved view) this position belongs to'),
  entityType: entityTypeSchema.describe('Slug of the positioned node entity'),
  entityId: z.number().int().describe('ID of the positioned node entity'),
  x: z.number().describe('Node x coordinate on the canvas'),
  y: z.number().describe('Node y coordinate on the canvas'),
  width: z.number().optional().describe('Optional node width'),
  height: z.number().optional().describe('Optional node height'),
});

export class UpsertCanvasLayoutDto extends createZodDto(UpsertCanvasLayoutSchema) {}
