// Backend enums (business effect: AgDR-LOCAL-0023 visibility/edit-policy/role
// ladder) come from the orval-generated contract, never hand-written unions.
export type {
  CollectionDtoEditPolicy as CollectionEditPolicy,
  CollectionMemberDtoRole as CollectionRole,
  CollectionDtoVisibility as CollectionVisibility,
} from '@/api/generated/schemas';

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  AddMemberDto as AddMemberRequest,
  CollectionDto as Collection,
  CollectionMemberDto as CollectionMember,
  CreateCollectionDto as CreateCollectionRequest,
  UpdateCollectionDto as UpdateCollectionRequest,
} from '@/api/generated/schemas';

/**
 * The fork endpoint takes no body server-side (rename-on-fork was never wired),
 * so this stays a local type; the api layer accepts but ignores it.
 */
export interface ForkCollectionRequest {
  name?: string;
}
