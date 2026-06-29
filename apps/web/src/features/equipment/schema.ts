import { z } from 'zod';

import { EquipmentDtoStatus } from '@/api/generated/schemas';

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT FORM SCHEMA - Zod validation for the equipment form
// ═══════════════════════════════════════════════════════════════════════════

export const equipmentFormSchema = z.object({
  name: z.string().min(1, 'equipment.validation.nameRequired'),
  type: z.string().default(''),
  brand: z.string().default(''),
  model: z.string().default(''),
  serialNumber: z.string().default(''),
  status: z
    .enum(Object.values(EquipmentDtoStatus) as [EquipmentDtoStatus, ...EquipmentDtoStatus[]])
    .default('OPERATIONAL'),
  nextMaintenanceDate: z.string().default(''),
  locationId: z.coerce.number().or(z.literal('')).default(''),
  notes: z.string().default(''),
});

export type EquipmentFormData = z.infer<typeof equipmentFormSchema>;
