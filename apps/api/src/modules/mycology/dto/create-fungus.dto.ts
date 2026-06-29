import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { FungusCategory, FungusType } from '../../../common/enums';

// AgDR-LOCAL-0046 Stage 1 — an org-contributed fungus (filed into the org's fork of
// the reference catalog). `source` is NOT here: it is server-stamped `org:<orgId>`
// (a client must never claim a curated/public-source provenance). Only descriptive
// reference fields are accepted; `id`/`source`/`organizationId` are never client-set.
export const CreateFungusSchema = z.strictObject({
  species: z.string().min(1).max(255).describe('Species name'),
  type: z.enum(FungusType).optional(),
  category: z.enum(FungusCategory).optional(),
  description: z.string().optional(),
  habitat: z.string().optional(),
  morphology: z.string().optional(),
  optimalTemperature: z.number().optional(),
  maximalTemperature: z.number().optional(),
  applications: z.string().optional(),
  metabolism: z.string().optional(),
  pathogenicity: z.string().optional(),
  cultureMedium: z.string().optional(),
  aerobic: z.boolean().optional(),
  dimorphic: z.boolean().optional(),
  encapsulated: z.boolean().optional(),
  melaninProducer: z.boolean().optional(),
  reproduction: z.string().optional(),
  toxins: z.string().optional(),
  allergens: z.string().optional(),
  secondaryMetabolites: z.array(z.string()).optional(),
  enzymes: z.array(z.string()).optional(),
  degradableSubstrates: z.array(z.string()).optional(),
  hosts: z.array(z.string()).optional(),
  collectionId: z.number().optional(),
});

export class CreateFungusDto extends createZodDto(CreateFungusSchema) {}
