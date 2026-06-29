import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateSupplierSchema = z.strictObject({
  name: z.string().min(1).max(255).describe('Supplier name'),
  siret: z.string().max(50).optional(),
  website: z.string().max(500).optional(),
  address: z.string().optional(),
  phone: z.string().max(30).optional(),
  email: z.email().max(255).optional(),
  paymentTerms: z.string().max(255).optional(),
  deliveryDelay: z.string().max(100).optional(),
  notes: z.string().optional(),
  collectionId: z.number().optional(),
});

export class CreateSupplierDto extends createZodDto(CreateSupplierSchema) {}
