import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { AnnotationColor } from '../../../common/enums';
import { entityTypeSchema } from '../../module-access/entity-vocabulary';

// AgDR-0065 — Zod DTO. `entityType` is the canonical cross-module morph-map slug
// (AgDR-LOCAL-0008), validated against the shared allow-list (positive validation,
// OWASP ASVS 5.1.3) instead of a module-local UPPERCASE enum.
export const CreateAnnotationSchema = z.strictObject({
  entityType: entityTypeSchema,
  entityId: z.int().positive().describe('ID of the annotated entity'),
  content: z.string().min(1).max(2000).describe('Annotation content'),
  color: z.enum(AnnotationColor).optional().describe('Annotation color'),
});

export class CreateAnnotationDto extends createZodDto(CreateAnnotationSchema) {}
