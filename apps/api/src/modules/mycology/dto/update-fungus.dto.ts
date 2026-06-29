import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { FungusCategory, FungusType } from '../../../common/enums';

// AgDR-LOCAL-0046 Stage 1 — partial edit of an org-forked fungus. `source` is not
// editable (provenance is immutable post-creation); only the org's own descriptive
// payload and the collection placement can change. Nullable scalars accept `null` to
// clear them; arrays are replaced wholesale.
export const UpdateFungusSchema = z.strictObject({
  species: z.string().min(1).max(255).optional(),
  type: z.enum(FungusType).nullable().optional(),
  category: z.enum(FungusCategory).nullable().optional(),
  description: z.string().nullable().optional(),
  habitat: z.string().nullable().optional(),
  morphology: z.string().nullable().optional(),
  optimalTemperature: z.number().nullable().optional(),
  maximalTemperature: z.number().nullable().optional(),
  applications: z.string().nullable().optional(),
  metabolism: z.string().nullable().optional(),
  pathogenicity: z.string().nullable().optional(),
  cultureMedium: z.string().nullable().optional(),
  aerobic: z.boolean().nullable().optional(),
  dimorphic: z.boolean().nullable().optional(),
  encapsulated: z.boolean().nullable().optional(),
  melaninProducer: z.boolean().nullable().optional(),
  reproduction: z.string().nullable().optional(),
  toxins: z.string().nullable().optional(),
  allergens: z.string().nullable().optional(),
  secondaryMetabolites: z.array(z.string()).optional(),
  enzymes: z.array(z.string()).optional(),
  degradableSubstrates: z.array(z.string()).optional(),
  hosts: z.array(z.string()).optional(),
  collectionId: z.number().nullable().optional(),
});

export class UpdateFungusDto extends createZodDto(UpdateFungusSchema) {}
