import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateSupplierContactSchema = z.strictObject({
  name: z.string().max(255).optional(),
  email: z.email().max(255).optional(),
  phone: z.string().max(30).optional(),
  role: z.string().max(100).optional(),
});

export class CreateSupplierContactDto extends createZodDto(CreateSupplierContactSchema) {}
