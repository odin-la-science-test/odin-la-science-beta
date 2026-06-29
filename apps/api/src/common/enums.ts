// Domain enums, re-exported from the Prisma-generated client.
//
// Controllers (and any layer that must not reach into the ORM directly, per
// AgDR-0067 — no-controller-to-prisma) import their domain vocabulary from here
// instead of from '@prisma/client'. The Prisma schema stays the single source of
// truth; this module is just the boundary-respecting indirection. Services,
// guards and the data layer may still import '@prisma/client' directly.
export {
  AnnotationColor,
  BacterialMorphology,
  CultureStatus,
  EquipmentStatus,
  EventColor,
  FungusCategory,
  FungusType,
  GramStatus,
  HemolysisType,
  MeetingStatus,
  MembershipStatus,
  NoteColor,
  OosStatus,
  OrganizationRole,
  OrganizationType,
  OrgDiscount,
  OrgTier,
  ProjectStatus,
  RecurrenceType,
  ReservationStatus,
  ShareType,
  SopStatus,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '@prisma/client';
