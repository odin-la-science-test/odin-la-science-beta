import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateSeatsSchema = z.strictObject({
  seatsTotal: z.int().min(0).nullable().optional(),
});

export class UpdateSeatsDto extends createZodDto(UpdateSeatsSchema) {}
