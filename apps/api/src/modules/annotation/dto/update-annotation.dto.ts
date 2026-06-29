import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { AnnotationColor } from '../../../common/enums';

// AgDR-0065 — Zod DTO (migrated from class-validator).
export const UpdateAnnotationSchema = z.strictObject({
  content: z.string().max(2000).optional().describe('Annotation content'),
  color: z.enum(AnnotationColor).optional().describe('Annotation color'),
});

export class UpdateAnnotationDto extends createZodDto(UpdateAnnotationSchema) {}
