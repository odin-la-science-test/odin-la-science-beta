// ═══════════════════════════════════════════════════════════════════════════
// SIGNETS TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `Signet`/`SignetItem`/… alias the orval-generated DTOs, so a backend contract
// change surfaces as a TS error here and in every consumer (the AgDR-0080
// fitness function). `SignetDto` now embeds `items` (the backend already loaded
// the relation; it just wasn't mapped). Items use `entityType` (was `moduleId`)
// and carry no `notes`; the hand-written `ownerName` is dropped (DTO = `ownerId`).
// `AddItemRequest` is the create-item DTO (`entityType` + `entityId`).
// ═══════════════════════════════════════════════════════════════════════════

export type {
  CreateSignetItemDto as AddItemRequest,
  CreateSignetDto as CreateSignetRequest,
  SignetDto as Signet,
  SignetItemDto as SignetItem,
  UpdateSignetDto as UpdateSignetRequest,
} from '@/api/generated/schemas';
