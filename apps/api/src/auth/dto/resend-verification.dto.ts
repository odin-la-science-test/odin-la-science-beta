import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO. Mirrors ForgotPasswordDto: public, email-in-body,
// anti-enumeration (the controller returns a generic success regardless).
export const ResendVerificationSchema = z.strictObject({
  email: z.email().describe('user@example.com'),
});

export class ResendVerificationDto extends createZodDto(ResendVerificationSchema) {}
