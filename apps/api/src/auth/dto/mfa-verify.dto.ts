import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const MfaVerifySchema = z.strictObject({
  token: z.string().length(6).describe('6-digit TOTP code'),
});

export class MfaVerifyDto extends createZodDto(MfaVerifySchema) {}
