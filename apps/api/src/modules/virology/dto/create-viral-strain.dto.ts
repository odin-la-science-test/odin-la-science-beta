import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-LOCAL-0046 Stage 1 — an org-contributed viral strain (filed into the org's
// fork of the reference catalog). `source` is NOT here: it is server-stamped
// `org:<orgId>` (a client must never claim a curated/public-source provenance).
// The taxon is shared reference data referenced by id (taxa are not collection-scoped).
export const CreateViralStrainSchema = z.strictObject({
  externalId: z.string().min(1).max(255).describe('Per-source anchor id'),
  name: z.string().min(1).max(255).describe('Strain name'),
  taxonId: z.number().describe('Existing ViralTaxon id'),
  vector: z.string().max(255).optional(),
  segmentCount: z.int().optional(),
  hostRange: z.array(z.string()).optional(),
  genbankAccessions: z.array(z.string()).optional(),
  pdbStructureIds: z.array(z.string()).optional(),
  uniprotAccessions: z.array(z.string()).optional(),
  collectionId: z.number().optional(),
});

export class CreateViralStrainDto extends createZodDto(CreateViralStrainSchema) {}
