import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateReferenceCollectionSchema = z.strictObject({
  name: z.string().min(1).max(255),
});

export class CreateReferenceCollectionDto extends createZodDto(CreateReferenceCollectionSchema) {}
