import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateCollectionSchema = z.strictObject({
  name: z.string().min(1).max(255).optional(),
  visibility: z.enum(['PRIVATE', 'TEAM', 'PUBLIC']).optional(),
  editPolicy: z.enum(['OWNER_ONLY', 'COLLABORATORS', 'TEAM']).optional(),
  forkable: z.boolean().optional(),
});

export class UpdateCollectionDto extends createZodDto(UpdateCollectionSchema) {}
