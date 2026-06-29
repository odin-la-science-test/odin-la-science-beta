import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Declaring a material usage in a MATERIAL block: picks an inventory item and a
// quantity, which is decremented from stock when recorded.
export const CreateMaterialUsageSchema = z.strictObject({
  inventoryItemId: z.int(),
  quantity: z.number().positive(),
  unit: z.string().max(50).optional(),
});

export class CreateMaterialUsageDto extends createZodDto(CreateMaterialUsageSchema) {}
