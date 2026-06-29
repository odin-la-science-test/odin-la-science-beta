import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateBlockLinkSchema = z.strictObject({
  sourceBlockId: z.int(),
  targetBlockId: z.int(),
  label: z.string().max(255).optional(),
});

export class CreateBlockLinkDto extends createZodDto(CreateBlockLinkSchema) {}
