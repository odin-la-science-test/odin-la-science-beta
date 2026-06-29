import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-LOCAL-0039 (#477, applies AgDR-0235) — the re-authentication challenge
// presented AT sign time (21 CFR Part 11 §11.200(a)(1); AgDR-0185), shared by every
// regulated SIGNED transition (SOP approval, quality validation, …). Verified by
// SignatureService, never stored. TOTP is required when MFA is on; password is the
// §11.200 fallback only when MFA is off (no downgrade — enforced in SignatureService).
export const signChallengeSchema = z.object({
  reauthMethod: z.enum(['totp', 'password']),
  reauthCredential: z.string().min(1),
});

export class SignChallengeDto extends createZodDto(signChallengeSchema) {}
