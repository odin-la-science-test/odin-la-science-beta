import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). Footgun preserved from the
// baseline: `token` has no format/length constraint (an empty token passes the
// DTO; it is validated at lookup, not here).
export const ResetPasswordSchema = z.strictObject({
  token: z.string(),
  newPassword: z.string().min(12),
});

export class ResetPasswordDto extends createZodDto(ResetPasswordSchema) {}
