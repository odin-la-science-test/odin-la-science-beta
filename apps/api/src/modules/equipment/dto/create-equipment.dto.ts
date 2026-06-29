import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { EquipmentStatus } from '../../../common/enums';
import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateEquipmentSchema = z.strictObject({
  name: z.string().min(1).max(255),
  type: z.string().max(255).optional(),
  brand: z.string().max(255).optional(),
  model: z.string().max(255).optional(),
  serialNumber: z.string().max(100).optional(),
  status: z.enum(EquipmentStatus).optional(),
  nextMaintenanceDate: isoDateString.optional(),
  locationId: z.int().positive().optional(),
  notes: z.string().optional(),
  collectionId: z.int().positive().optional(),
});

export class CreateEquipmentDto extends createZodDto(CreateEquipmentSchema) {}
