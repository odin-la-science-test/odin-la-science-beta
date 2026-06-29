import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { BacterialMorphology, GramStatus, HemolysisType } from '../../../common/enums';

// AgDR-LOCAL-0046 Stage 1 — an org-contributed bacterium (filed into the org's fork
// of the reference catalog). `source` is NOT here: it is server-stamped `org:<orgId>`
// (a client must never claim a curated/public-source provenance). Only descriptive
// reference fields are accepted; `id`/`source`/`organizationId` are never client-set.
export const CreateBacteriumSchema = z.strictObject({
  species: z.string().min(1).max(255).describe('Species name'),
  strain: z.string().max(255).optional(),
  gram: z.enum(GramStatus).optional(),
  morpho: z.enum(BacterialMorphology).optional(),
  genomeSize: z.number().optional(),
  mlst: z.string().max(255).optional(),
  pathogenicity: z.string().optional(),
  habitat: z.string().optional(),
  maldiProfile: z.string().optional(),
  catalase: z.boolean().optional(),
  oxydase: z.boolean().optional(),
  coagulase: z.boolean().optional(),
  lactose: z.boolean().optional(),
  indole: z.boolean().optional(),
  mannitol: z.boolean().optional(),
  mobilite: z.boolean().optional(),
  hemolyse: z.enum(HemolysisType).optional(),
  plasmids: z.array(z.string()).optional(),
  snpSignature: z.array(z.int()).optional(),
  resistanceGenes: z.array(z.string()).optional(),
  virulenceFactors: z.array(z.string()).optional(),
  collectionId: z.number().optional(),
});

export class CreateBacteriumDto extends createZodDto(CreateBacteriumSchema) {}
