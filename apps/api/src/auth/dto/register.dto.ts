import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). Contract kept identical to
// the class-validator baseline (auth-dto-validation.spec.ts): password floor 12,
// no complexity rule, fields max 255.
export const RegisterSchema = z.strictObject({
  email: z.email().max(255).describe('user@example.com'),
  password: z.string().min(12).max(255),
  firstName: z.string().min(1).max(255),
  lastName: z.string().min(1).max(255),
});

export class RegisterDto extends createZodDto(RegisterSchema) {}
