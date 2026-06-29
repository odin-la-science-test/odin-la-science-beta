import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const ForgotPasswordSchema = z.strictObject({
  email: z.email().describe('user@example.com'),
});

export class ForgotPasswordDto extends createZodDto(ForgotPasswordSchema) {}
