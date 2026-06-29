import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). `extraRecipientIds` keeps
// the `@Type(() => Number)` element coercion via z.coerce.number().int().
export const ReplyMailSchema = z.strictObject({
  body: z.string().min(1),
  extraRecipientIds: z.array(z.coerce.number().int().min(1)).optional(),
});

export class ReplyMailDto extends createZodDto(ReplyMailSchema) {}
