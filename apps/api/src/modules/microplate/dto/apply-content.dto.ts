import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { CreateWellContentSchema } from './create-well-content.dto';

// Bulk apply a content to a SELECTION of positions (user requirement: "ajouter
// des choses dans les puits sélectionnés"). Wells that don't exist yet at a
// position are created on the fly, then the content is attached to each.
export const ApplyContentSchema = z.strictObject({
  positions: z
    .array(
      z.strictObject({
        row: z.string().min(1).max(5),
        column: z.int(),
      }),
    )
    .min(1)
    .max(384),
  content: CreateWellContentSchema,
});

export class ApplyContentDto extends createZodDto(ApplyContentSchema) {}
