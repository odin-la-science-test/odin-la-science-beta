import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { entityTypeSchema } from '../../module-access/entity-vocabulary';

// AgDR-0065 — Zod DTO. Shared `entityType` morph-map validation (AgDR-LOCAL-0008):
// the same allow-list contract as annotation + signet, replacing the free string.
export const AddFavoriteSchema = z.strictObject({
  entityType: entityTypeSchema,
  // .positive() keeps create in lock-step with DELETE /favorites/:entityType/:entityId,
  // whose `IdPipe` rejects ids < 1. Without it, a favorite created with entityId <= 0
  // was un-deletable (orphan) and the asymmetry was a silent accept (#739).
  entityId: z.int().positive(),
});

export class AddFavoriteDto extends createZodDto(AddFavoriteSchema) {}
