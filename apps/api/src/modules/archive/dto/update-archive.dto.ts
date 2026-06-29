import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { commaJoinedTags } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator). `tags` is normalised
// (array -> comma-joined string) by the shared commaJoinedTags helper.
export const UpdateArchiveEntrySchema = z.strictObject({
  tags: commaJoinedTags.optional().describe('Comma-separated tags'),
  notes: z.string().optional().describe('Notes (sanitized HTML)'),
});

export class UpdateArchiveEntryDto extends createZodDto(UpdateArchiveEntrySchema) {}
