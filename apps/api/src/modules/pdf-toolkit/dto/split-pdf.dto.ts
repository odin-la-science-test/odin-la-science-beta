import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const PageRangeSchema = z.strictObject({
  start: z.number().int().min(1).describe('1-based first page (inclusive)'),
  end: z.number().int().min(1).describe('1-based last page (inclusive)'),
  name: z.string().max(255).optional().describe('Name for the extracted document'),
});

// Zod DTO (AgDR-0065). `strictObject` mirrors the global pipe's forbidNonWhitelisted.
export const SplitPdfSchema = z.strictObject({
  ranges: z
    .array(PageRangeSchema)
    .min(1)
    .optional()
    .describe('Page ranges to extract; each becomes a new document. Omit to split per page.'),
});

export class SplitPdfDto extends createZodDto(SplitPdfSchema) {}
