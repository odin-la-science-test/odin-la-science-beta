import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Zod DTO (AgDR-0065). `strictObject` mirrors the global pipe's forbidNonWhitelisted.
export const UpdatePdfDocumentSchema = z.strictObject({
  name: z.string().min(1).max(255).optional().describe('New display name'),
});

export class UpdatePdfDocumentDto extends createZodDto(UpdatePdfDocumentSchema) {}
