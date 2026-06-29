import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// The CSL-JSON subset returned by GET /references/resolve-doi (AgDR-LOCAL-0019),
// already extracted server-side from Crossref / DataCite so the browser never
// calls those APIs directly (#286).
export const ResolvedReferenceSchema = z.object({
  doi: z.string(),
  title: z.string().nullable(),
  authors: z.array(z.string()),
  containerTitle: z.string().nullable(),
  published: z.number().int().nullable(),
  type: z.string().nullable(),
  source: z.enum(['crossref', 'datacite']),
});

export class ResolvedReferenceDto extends createZodDto(ResolvedReferenceSchema) {}
