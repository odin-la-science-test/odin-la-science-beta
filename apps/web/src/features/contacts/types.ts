// ═══════════════════════════════════════════════════════════════════════════
// CONTACTS TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `Contact`/`CreateContactRequest`/`UpdateContactRequest` are aliases over the
// orval-generated DTOs, so a backend contract change surfaces as a TS error here
// and in every consumer (the AgDR-0080 fitness function). Fields the NestJS
// backend never returns are intentionally absent — the types stay in lockstep
// with the contract, never hand-maintained.
// ═══════════════════════════════════════════════════════════════════════════

export type {
  ContactDto as Contact,
  CreateContactDto as CreateContactRequest,
  UpdateContactDto as UpdateContactRequest,
} from '@/api/generated/schemas';
