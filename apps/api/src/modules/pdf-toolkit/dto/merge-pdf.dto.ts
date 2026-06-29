import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Zod DTO (AgDR-0065). `strictObject` mirrors the global pipe's forbidNonWhitelisted.
export const MergePdfSchema = z.strictObject({
  sourceIds: z
    .array(z.number().int())
    .min(2)
    .describe('IDs of the owned PDF documents to merge, applied in array order'),
  name: z.string().max(255).optional().describe('Name for the merged document'),
});

export class MergePdfDto extends createZodDto(MergePdfSchema) {}
