import { createZodDto } from 'nestjs-zod';

import { CreateSupplierSchema } from './create-supplier.dto';

// AgDR-0065 — partial of the create schema (replaces swagger PartialType, which
// produced a non-Zod class the hybrid pipe rejected). All fields optional, strict.
export const UpdateSupplierSchema = CreateSupplierSchema.partial();
export class UpdateSupplierDto extends createZodDto(UpdateSupplierSchema) {}
