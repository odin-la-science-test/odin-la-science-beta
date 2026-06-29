import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { EquipmentStatus } from '../../../common/enums';
import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateEquipmentSchema = z.strictObject({
  name: z.string().min(1).max(255).optional(),
  type: z.string().max(255).optional(),
  brand: z.string().max(255).optional(),
  model: z.string().max(255).optional(),
  serialNumber: z.string().max(100).optional(),
  status: z.enum(EquipmentStatus).optional(),
  nextMaintenanceDate: isoDateString.nullable().optional(),
  // `.min(1)` (not `.positive()`): for a nullable int the zod->OpenAPI converter
  // emits 3.1-style numeric `exclusiveMinimum`, which the 3.0 contract validator
  // rejects. `minimum: 1` is the equivalent positive-int guard in valid 3.0.
  locationId: z.int().min(1).nullable().optional(),
  notes: z.string().nullable().optional(),
  collectionId: z.int().min(1).nullable().optional(),
});

export class UpdateEquipmentDto extends createZodDto(UpdateEquipmentSchema) {}
