import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). Partial update: fields
// typed `T | null` map to `.nullable().optional()` (preserves the declared type).
export const UpdateInventoryItemSchema = z.strictObject({
  name: z.string().min(1).max(255).optional(),
  type: z.string().max(100).optional(),
  quantity: z.number().optional(),
  unit: z.string().max(50).nullable().optional(),
  minQuantity: z.number().nullable().optional(),
  lotNumber: z.string().max(100).nullable().optional(),
  supplier: z.string().max(255).nullable().optional(),
  expirationDate: isoDateString.nullable().optional(),
  storageLocationId: z.int().nullable().optional(),
  notes: z.string().nullable().optional(),
  collectionId: z.int().nullable().optional(),
});

export class UpdateInventoryItemDto extends createZodDto(UpdateInventoryItemSchema) {}
