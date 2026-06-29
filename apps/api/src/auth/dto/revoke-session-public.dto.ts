import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). @IsUUID -> z.uuid().
export const RevokeSessionPublicSchema = z.strictObject({
  email: z.email(),
  password: z.string().min(1),
  sessionId: z.uuid(),
});

export class RevokeSessionPublicDto extends createZodDto(RevokeSessionPublicSchema) {}
