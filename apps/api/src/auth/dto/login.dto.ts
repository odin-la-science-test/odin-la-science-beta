import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). `strictObject` reproduces
// the production pipe's `forbidNonWhitelisted` (unknown keys rejected). Contract
// kept identical to the class-validator baseline (auth-dto-validation.spec.ts).
export const LoginSchema = z.strictObject({
  email: z.email().describe('user@example.com'),
  password: z.string().min(1).describe('Password'),
  mfaCode: z.string().length(6).optional().describe('TOTP code if MFA is active'),
  recoveryCode: z
    .string()
    // 8-byte cryptographically-random hex = 16 chars (AgDR-0185, mfa.service.ts
    // randomBytes(8).toString('hex')). Must match the generator, else the
    // lockout escape-hatch is permanently unusable.
    .length(16)
    .optional()
    .describe('MFA recovery code (if TOTP is unavailable)'),
});

export class LoginDto extends createZodDto(LoginSchema) {}
