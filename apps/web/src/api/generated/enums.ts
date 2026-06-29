// ═══════════════════════════════════════════════════════════════════════════
// ENUMS — alias semantiques OLS au-dessus des enums generes par orval (AgDR-0080).
// Source de verite : enums Prisma backend (schema.prisma → @ApiProperty({enum}) →
// OpenAPI → orval). Aucune valeur hardcodee : chaque type derive du client genere
// (./schemas/* pour les enums par-champ, ./module-access pour le param de route).
// orval est l'unique codegen (AgDR-0080) : pas de generateur openapi-typescript
// parallele.
// ═══════════════════════════════════════════════════════════════════════════

import type { NotificationDto } from './schemas';
import type { moduleAccessControllerGetByType } from './module-access/module-access';

// Enums par-champ generes par orval, re-exportes sous les noms semantiques OLS.
export type {
  UserDtoRole as RoleType,
  BacteriumDtoGram as GramStatus,
  BacteriumDtoMorpho as BacterialMorphology,
  BacteriumDtoHemolyse as HemolysisType,
  FungusDtoType as FungusType,
  FungusDtoCategory as FungusCategory,
  TicketDtoCategory as TicketCategory,
  TicketDtoPriority as TicketPriority,
  TicketDtoStatus as TicketStatus,
  SharedItemDtoType as ShareType,
  NoteDtoColor as NoteColor,
  CalendarEventDtoColor as EventColor,
  CalendarEventDtoRecurrence as RecurrenceType,
  OrganizationDtoType as OrganizationType,
  OrgMemberDtoRole as OrganizationRole,
  OrgMemberDtoStatus as MembershipStatus,
  ProjectDtoStatus as ProjectStatus,
  ProjectMemberDtoRole as ProjectMemberRole,
  ReservationDtoStatus as ReservationStatus,
  AnnotationDtoColor as AnnotationColor,
  MeetingDtoStatus as MeetingStatus,
  EquipmentDtoStatus as EquipmentStatus,
  OosAlertDtoStatus as OosStatus,
  StandardProcedureDtoStatus as SopStatus,
} from './schemas';

// NotificationDto.type est `string` cote backend (pas d'enum Prisma) → ce type
// reste volontairement large. Un enum NotificationType backend = follow-up.
export type NotificationType = NonNullable<NotificationDto['type']>;

// ModuleType vient d'un param de route (pas un DTO) : orval l'inline dans la
// signature de l'operation generee → derive du 1er parametre de la fonction.
export type ModuleType = Parameters<typeof moduleAccessControllerGetByType>[0];
