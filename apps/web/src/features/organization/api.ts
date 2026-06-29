import {
  organizationControllerAcceptInvitation,
  organizationControllerAddMember,
  organizationControllerCreate,
  organizationControllerCreateSupervision,
  organizationControllerDelete,
  organizationControllerDeleteSupervision,
  organizationControllerFindAll,
  organizationControllerFindAllAdmin,
  organizationControllerFindById,
  organizationControllerGetMembers,
  organizationControllerGetMySupervisees,
  organizationControllerGetMySupervisors,
  organizationControllerGetSupervisions,
  organizationControllerLeaveOrganization,
  organizationControllerRemoveMember,
  organizationControllerSearch,
  organizationControllerUpdate,
  organizationControllerUpdateMemberRole,
  organizationControllerUpdateSeats,
} from '@/api/generated/organizations/organizations';
import type { ApiResult } from '@/api/module-api-factory';

import type {
  AddMemberRequest,
  CreateOrganizationRequest,
  CreateSupervisionRequest,
  Organization,
  OrganizationMembership,
  SupervisionRelationship,
  UpdateMemberRoleRequest,
  UpdateOrganizationRequest,
  UpdateSeatsRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ORGANIZATION API — backed by the orval-generated client (AgDR-0080)
//
// `{ data }`-shaped wrappers so the hooks keep their `.then((res) => res.data)`
// unwrap (void ops return the orval promise directly). The six member/
// supervision-lifecycle endpoints + org delete now exist server-side (commit
// 158a57f5); member/supervision/org DTOs carry resolved display names.
// ═══════════════════════════════════════════════════════════════════════════

export const organizationApi = {
  getMyOrganizations: (): Promise<ApiResult<Organization[]>> =>
    organizationControllerFindAll().then((r) => ({ data: r.data })),

  getById: (id: number): Promise<ApiResult<Organization>> =>
    organizationControllerFindById(id).then((data) => ({ data })),

  search: (query: string): Promise<ApiResult<Organization[]>> =>
    organizationControllerSearch({ query }).then((r) => ({ data: r.data })),

  create: (data: CreateOrganizationRequest): Promise<ApiResult<Organization>> =>
    organizationControllerCreate(data).then((d) => ({ data: d })),

  update: (id: number, data: UpdateOrganizationRequest): Promise<ApiResult<Organization>> =>
    organizationControllerUpdate(id, data).then((d) => ({ data: d })),

  deleteOrg: (id: number) => organizationControllerDelete(id),

  // ─── Admin ───

  getAllOrganizations: (): Promise<ApiResult<Organization[]>> =>
    organizationControllerFindAllAdmin().then((r) => ({ data: r.data })),

  updateSeats: (id: number, data: UpdateSeatsRequest): Promise<ApiResult<Organization>> =>
    organizationControllerUpdateSeats(id, data).then((d) => ({ data: d })),

  // ─── Members ───

  getMembers: (orgId: number): Promise<ApiResult<OrganizationMembership[]>> =>
    organizationControllerGetMembers(orgId).then((r) => ({ data: r.data })),

  addMember: (orgId: number, data: AddMemberRequest): Promise<ApiResult<OrganizationMembership>> =>
    organizationControllerAddMember(orgId, data).then((d) => ({ data: d })),

  updateMemberRole: (
    orgId: number,
    membershipId: number,
    data: UpdateMemberRoleRequest,
  ): Promise<ApiResult<OrganizationMembership>> =>
    organizationControllerUpdateMemberRole(orgId, membershipId, data).then((d) => ({
      data: d,
    })),

  removeMember: (orgId: number, membershipId: number) =>
    organizationControllerRemoveMember(orgId, membershipId),

  acceptInvitation: (orgId: number): Promise<ApiResult<OrganizationMembership>> =>
    organizationControllerAcceptInvitation(orgId).then((d) => ({ data: d })),

  leaveOrganization: (orgId: number) => organizationControllerLeaveOrganization(orgId),

  // ─── Supervisions ───

  getSupervisions: (orgId: number): Promise<ApiResult<SupervisionRelationship[]>> =>
    organizationControllerGetSupervisions(orgId).then((r) => ({ data: r.data })),

  createSupervision: (
    orgId: number,
    data: CreateSupervisionRequest,
  ): Promise<ApiResult<SupervisionRelationship>> =>
    organizationControllerCreateSupervision(orgId, data).then((d) => ({ data: d })),

  deleteSupervision: (orgId: number, supervisionId: number) =>
    organizationControllerDeleteSupervision(orgId, supervisionId),

  getMySupervisees: (orgId: number): Promise<ApiResult<SupervisionRelationship[]>> =>
    organizationControllerGetMySupervisees(orgId).then((r) => ({ data: r.data })),

  getMySupervisors: (orgId: number): Promise<ApiResult<SupervisionRelationship[]>> =>
    organizationControllerGetMySupervisors(orgId).then((r) => ({ data: r.data })),
};
