import { z } from 'zod';

import { ANNOTATION_COLORS } from '@/api/generated/enum-values';

// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATION FORM SCHEMA - Zod validation for the annotation form
// ═══════════════════════════════════════════════════════════════════════════

export const annotationFormSchema = z.object({
  content: z.string().min(1, 'annotations.validation.contentRequired'),
  entityType: z.string().min(1, 'annotations.validation.entityTypeRequired'),
  entityId: z.coerce.number().int().positive('annotations.validation.entityIdRequired'),
  color: z.enum(ANNOTATION_COLORS).default('YELLOW'),
});

export type AnnotationFormData = z.infer<typeof annotationFormSchema>;
