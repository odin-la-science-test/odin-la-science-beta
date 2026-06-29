import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// AgDR-LOCAL-0046 Stage 1 — partial edit of an org-forked viral strain. Neither
// `source` nor `externalId` nor `taxonId` is editable (provenance + identity +
// classification are immutable post-creation); only the org's own descriptive
// payload and the collection placement can change.
export const UpdateViralStrainSchema = z.strictObject({
  name: z.string().min(1).max(255).optional(),
  vector: z.string().max(255).nullable().optional(),
  segmentCount: z.int().nullable().optional(),
  hostRange: z.array(z.string()).optional(),
  genbankAccessions: z.array(z.string()).optional(),
  pdbStructureIds: z.array(z.string()).optional(),
  uniprotAccessions: z.array(z.string()).optional(),
  collectionId: z.number().nullable().optional(),
});

export class UpdateViralStrainDto extends createZodDto(UpdateViralStrainSchema) {}
