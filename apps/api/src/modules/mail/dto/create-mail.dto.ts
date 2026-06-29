import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator). `recipientIds` keeps the
// `@Type(() => Number)` element coercion via z.coerce.number().int().
export const CreateMailSchema = z.strictObject({
  subject: z.string().min(1).max(500),
  body: z.string().min(1),
  recipientIds: z.array(z.coerce.number().int().min(1)).min(1),
});

export class CreateMailDto extends createZodDto(CreateMailSchema) {}
