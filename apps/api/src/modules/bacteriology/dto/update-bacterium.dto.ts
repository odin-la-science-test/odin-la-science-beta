import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { BacterialMorphology, GramStatus, HemolysisType } from '../../../common/enums';

// AgDR-LOCAL-0046 Stage 1 — partial edit of an org-forked bacterium. `source` is not
// editable (provenance is immutable post-creation); only the org's own descriptive
// payload and the collection placement can change. Nullable scalars accept `null` to
// clear them; arrays are replaced wholesale.
export const UpdateBacteriumSchema = z.strictObject({
  species: z.string().min(1).max(255).optional(),
  strain: z.string().max(255).nullable().optional(),
  gram: z.enum(GramStatus).nullable().optional(),
  morpho: z.enum(BacterialMorphology).nullable().optional(),
  genomeSize: z.number().nullable().optional(),
  mlst: z.string().max(255).nullable().optional(),
  pathogenicity: z.string().nullable().optional(),
  habitat: z.string().nullable().optional(),
  maldiProfile: z.string().nullable().optional(),
  catalase: z.boolean().nullable().optional(),
  oxydase: z.boolean().nullable().optional(),
  coagulase: z.boolean().nullable().optional(),
  lactose: z.boolean().nullable().optional(),
  indole: z.boolean().nullable().optional(),
  mannitol: z.boolean().nullable().optional(),
  mobilite: z.boolean().nullable().optional(),
  hemolyse: z.enum(HemolysisType).nullable().optional(),
  plasmids: z.array(z.string()).optional(),
  snpSignature: z.array(z.int()).optional(),
  resistanceGenes: z.array(z.string()).optional(),
  virulenceFactors: z.array(z.string()).optional(),
  collectionId: z.number().nullable().optional(),
});

export class UpdateBacteriumDto extends createZodDto(UpdateBacteriumSchema) {}
