// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIERS TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `Supplier`/`SupplierContact`/… alias the orval-generated DTOs, so a backend
// contract change surfaces as a TS error here and in every consumer (the
// AgDR-0080 fitness function). A contact carries a single `name` (the FE used
// `firstName`/`lastName`) and no `notes`. No update-contact type: the backend
// exposes no `PUT /suppliers/{id}/contacts/{contactId}` route.
// ═══════════════════════════════════════════════════════════════════════════

export type {
  CreateSupplierContactDto as CreateSupplierContactRequest,
  CreateSupplierDto as CreateSupplierRequest,
  SupplierDto as Supplier,
  SupplierContactDto as SupplierContact,
  UpdateSupplierDto as UpdateSupplierRequest,
} from '@/api/generated/schemas';
