import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { commaJoinedTags } from '../../../common/validation/zod-helpers';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const CreateReferenceSchema = z.strictObject({
  title: z.string().min(1).max(500),
  authors: z.string().max(1000).optional(),
  journal: z.string().max(255).optional(),
  year: z.int().optional(),
  doi: z.string().max(100).optional(),
  abstractText: z.string().max(5000).optional(),
  type: z.string().max(50).optional(),
  tags: commaJoinedTags.optional(),
  // OWASP ASVS 5.1.3 — positive validation: pdfUrl is rendered as a clickable
  // link by the frontend, so only http(s) URLs are accepted (rejects
  // `javascript:` and other dangerous schemes).
  pdfUrl: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .optional(),
  notes: z.string().max(2000).optional(),
  collectionId: z.int().optional(),
});

export class CreateReferenceDto extends createZodDto(CreateReferenceSchema) {}
