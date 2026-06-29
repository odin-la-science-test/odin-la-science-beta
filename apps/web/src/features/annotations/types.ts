// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATIONS TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `Annotation`/`Create…`/`Update…` alias the orval-generated DTOs, so a backend
// contract change surfaces as a TS error here and in every consumer (the
// AgDR-0080 fitness function). The hand-written interface carried a dead
// `ownerName` the backend never returns (it returns `ownerId`, and annotations
// are always scoped to the current user) — the redundant owner row is dropped.
// ═══════════════════════════════════════════════════════════════════════════

import type { AnnotationColor } from '@/api/generated/enums';

export type { AnnotationColor } from '@/api/generated/enums';
export type {
  AnnotationDto as Annotation,
  CreateAnnotationDto as CreateAnnotationRequest,
  UpdateAnnotationDto as UpdateAnnotationRequest,
} from '@/api/generated/schemas';

// ─── Colour visual mapping (single source of truth) ───
// The AnnotationColor → dot-class / i18n-key / option-order knowledge lived in
// three independent copies across config.tsx, annotation-detail.tsx and
// annotation-editor.tsx. Centralised here next to the enum it describes.

/** Closed, ordered list of selectable annotation colours. */
export const ANNOTATION_COLORS: AnnotationColor[] = ['YELLOW', 'GREEN', 'BLUE', 'PINK'];

/** Tailwind background class for an annotation colour's dot/swatch. */
export function getAnnotationColorDotClass(color: AnnotationColor): string {
  switch (color) {
    case 'YELLOW':
      return 'bg-yellow-500';
    case 'GREEN':
      return 'bg-green-500';
    case 'BLUE':
      return 'bg-blue-500';
    case 'PINK':
      return 'bg-pink-500';
  }
}

/** i18n key for an annotation colour's display label. */
export function getAnnotationColorLabelKey(color: AnnotationColor): string {
  return `annotations.color.${color}`;
}
