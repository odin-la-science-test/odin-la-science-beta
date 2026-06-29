// ═══════════════════════════════════════════════════════════════════════════
// REFERENCES TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `Reference` aliases the orval-generated DTO (the AgDR-0080 fitness function).
// The ReferenceCollection types stay hand-written until the reference-collections
// resource is migrated (next commit).
// ═══════════════════════════════════════════════════════════════════════════

const REFERENCE_TYPE_KEYS: Record<string, string> = {
  ARTICLE: 'references.types.ARTICLE',
  BOOK: 'references.types.BOOK',
  THESIS: 'references.types.THESIS',
  REPORT: 'references.types.REPORT',
  PREPRINT: 'references.types.PREPRINT',
  OTHER: 'references.types.OTHER',
};

export function getReferenceTypeLabelKey(type: string): string {
  return REFERENCE_TYPE_KEYS[type] ?? type;
}

export type {
  CreateReferenceDto as CreateReferenceRequest,
  ReferenceDto as Reference,
  UpdateReferenceDto as UpdateReferenceRequest,
} from '@/api/generated/schemas';

// `ReferenceCollection` aliases the orval DTO: { id, name, itemCount, ownerId }.
// The hand-written `description`/`createdAt` were never backend columns. Create
// and update both take the same `{ name }` DTO (the backend has no update DTO).
export type {
  CreateReferenceCollectionDto as CreateReferenceCollectionRequest,
  ReferenceCollectionDto as ReferenceCollection,
  CreateReferenceCollectionDto as UpdateReferenceCollectionRequest,
} from '@/api/generated/schemas';
