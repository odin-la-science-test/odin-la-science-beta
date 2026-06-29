// ═══════════════════════════════════════════════════════════════════════════
// ORGANIZATION TYPES - Domain types for organization module
// ═══════════════════════════════════════════════════════════════════════════

// Organisation enums: derived from the OpenAPI contract (schema.ts → enums.ts), itself
// generated from the Prisma backend enums. No hardcoded values here.
export type { MembershipStatus, OrganizationRole, OrganizationType } from '@/api/generated/enums';

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  AddOrgMemberDto as AddMemberRequest,
  CreateOrganizationDto as CreateOrganizationRequest,
  CreateSupervisionDto as CreateSupervisionRequest,
  OrganizationDto as Organization,
  OrgMemberDto as OrganizationMembership,
  OrgSupervisionDto as SupervisionRelationship,
  UpdateMemberRoleDto as UpdateMemberRoleRequest,
  UpdateOrganizationDto as UpdateOrganizationRequest,
  UpdateSeatsDto as UpdateSeatsRequest,
} from '@/api/generated/schemas';
