import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { isoDateString } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateInventoryItemSchema = z.strictObject({
  name: z.string().min(1).max(255),
  type: z.string().min(1).max(100),
  quantity: z.number().optional(),
  unit: z.string().max(50).optional(),
  minQuantity: z.number().optional(),
  lotNumber: z.string().max(100).optional(),
  supplier: z.string().max(255).optional(),
  expirationDate: isoDateString.optional(),
  storageLocationId: z.int().optional(),
  notes: z.string().optional(),
  collectionId: z.int().optional(),
});

export class CreateInventoryItemDto extends createZodDto(CreateInventoryItemSchema) {}
