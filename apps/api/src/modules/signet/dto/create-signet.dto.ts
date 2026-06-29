import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { entityTypeSchema } from '../../module-access/entity-vocabulary';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateSignetSchema = z.strictObject({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
});

export class CreateSignetDto extends createZodDto(CreateSignetSchema) {}

export const UpdateSignetSchema = z.strictObject({
  name: z.string().max(255).optional(),
  description: z.string().optional(),
});

export class UpdateSignetDto extends createZodDto(UpdateSignetSchema) {}

// `entityType` uses the shared morph-map allow-list (AgDR-LOCAL-0008), identical
// to annotation + favorites.
export const CreateSignetItemSchema = z.strictObject({
  entityType: entityTypeSchema,
  entityId: z.int(),
});

export class CreateSignetItemDto extends createZodDto(CreateSignetItemSchema) {}
