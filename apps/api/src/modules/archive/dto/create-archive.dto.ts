import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { commaJoinedTags } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `tags` is normalised
// (array -> comma-joined string) by the shared commaJoinedTags helper.
export const CreateArchiveEntrySchema = z.strictObject({
  sourceModule: z.string().min(1).max(50).describe('Source module of the archived entity'),
  entityId: z.int().positive().describe('ID of the archived entity'),
  entityType: z.string().min(1).max(100).describe('Type of the archived entity'),
  entitySnapshot: z.string().min(1).describe('JSON snapshot of the entity'),
  tags: commaJoinedTags.optional().describe('Comma-separated tags'),
  notes: z.string().optional().describe('Notes (sanitized HTML)'),
});

export class CreateArchiveEntryDto extends createZodDto(CreateArchiveEntrySchema) {}
