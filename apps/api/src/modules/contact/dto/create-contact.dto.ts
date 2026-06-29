import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). All fields optional;
// `strictObject` reproduces the production pipe's forbidNonWhitelisted.
export const CreateContactSchema = z.strictObject({
  firstName: z.string().max(255).optional(),
  lastName: z.string().max(255).optional(),
  email: z.email().max(255).optional(),
  phone: z.string().max(30).optional(),
  organization: z.string().max(255).optional(),
  jobTitle: z.string().max(255).optional(),
  notes: z.string().optional(),
  favorite: z.boolean().optional(),
  // `.int().positive()` (#738): `collectionId` is fed to `BigInt(...)`, where a
  // fractional value throws a RangeError → 500.
  collectionId: z.int().positive().optional(),
});

export class CreateContactDto extends createZodDto(CreateContactSchema) {}
