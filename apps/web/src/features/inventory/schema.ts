import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// INVENTORY FORM SCHEMA - Zod validation for the inventory form
// ═══════════════════════════════════════════════════════════════════════════

export const inventoryItemFormSchema = z.object({
  name: z.string().min(1, 'inventory.validation.nameRequired'),
  type: z.string().min(1, 'inventory.validation.typeRequired'),
  quantity: z.coerce.number().min(0, 'inventory.validation.quantityMin'),
  unit: z.string().default(''),
  minQuantity: z.coerce.number().min(0).or(z.literal('')).default(''),
  lotNumber: z.string().default(''),
  supplier: z.string().default(''),
  expirationDate: z.string().default(''),
  storageLocationId: z.coerce.number().or(z.literal('')).default(''),
  notes: z.string().default(''),
});

export type InventoryItemFormData = z.infer<typeof inventoryItemFormSchema>;
