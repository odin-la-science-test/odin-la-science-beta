import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
//
// `currentPassword` deliberately floors at min(8), NOT the min(12) used by
// register/reset — and this asymmetry is intentional, not a footgun. This field
// only gates an ALREADY-AUTHENTICATED re-check: the caller holds a valid session
// and is confirming their identity to disable MFA, not choosing a new password.
// The min(12) policy applies where a password is SET (register/reset); raising
// this floor to 12 would instead lock out legacy users whose existing password
// is 9–11 chars under a prior policy — they could never disable MFA. The strong
// floor belongs at password-creation time; here it would only deny service.
export const MfaDisableSchema = z.strictObject({
  currentPassword: z.string().min(8),
  token: z.string().length(6).describe('6-digit TOTP code'),
});

export class MfaDisableDto extends createZodDto(MfaDisableSchema) {}
