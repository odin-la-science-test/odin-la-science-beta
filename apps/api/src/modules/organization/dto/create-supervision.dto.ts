import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateSupervisionSchema = z.strictObject({
  supervisorId: z.int(),
  superviseeId: z.int(),
});

export class CreateSupervisionDto extends createZodDto(CreateSupervisionSchema) {}
