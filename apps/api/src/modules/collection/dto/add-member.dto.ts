import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const AddMemberSchema = z.strictObject({
  userId: z.number(),
  role: z.enum(['VIEWER', 'EDITOR']),
});

export class AddMemberDto extends createZodDto(AddMemberSchema) {}
