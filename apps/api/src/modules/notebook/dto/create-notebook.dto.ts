import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateNotebookSchema = z.strictObject({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  collectionId: z.number().optional(),
});

export class CreateNotebookDto extends createZodDto(CreateNotebookSchema) {}
