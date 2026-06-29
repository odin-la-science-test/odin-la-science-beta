import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Organization, OrganizationMembership, SupervisionRelationship } from '@prisma/client';
import { MembershipStatus, OrganizationRole, OrganizationType } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { coerceEnum } from '../../common/coerce-enum';
import { PrismaService } from '../../prisma/prisma.service';
import { SYSTEM_ORG_NAME } from '../collection/atlas-catalog.constants';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { ProvisionOrganizationDto } from './dto/provision-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { UpdateSeatsDto } from './dto/update-seats.dto';

export type OrganizationWithSeats = Organization & {
  seatsUsed: number;
  memberCount: number;
  createdByName: string;
};

/**
 * Seat usage = count of ACTIVE memberships. One authoritative representation of
 * the include + projection, shared by every org read path (AgDR-0154 DRY).
 */
const ACTIVE_MEMBER_COUNT_INCLUDE = {
  _count: {
    select: {
      memberships: { where: { status: MembershipStatus.ACTIVE } },
    },
  },
} as const;

type OrgWithActiveCount = Organization & {
  _count: { memberships: number };
};

function toSeats<T extends OrgWithActiveCount>(
  org: T,
): Omit<T, '_count'> & { seatsUsed: number; memberCount: number } {
  const { _count, ...rest } = org;
  return {
    ...rest,
    seatsUsed: _count.memberships,
    memberCount: _count.memberships,
  };
}

export interface EnrichedMember extends OrganizationMembership {
  organizationName: string;
  userEmail: string;
  userFullName: string;
  userAvatarId: string | null;
}

export interface EnrichedSupervision extends SupervisionRelationship {
  supervisorName: string;
  supervisorAvatarId: string | null;
  superviseeName: string;
  superviseeAvatarId: string | null;
}

// Re-exported from the dependency-free constants module (the shared source of truth
// the Prisma seed also imports — see atlas-catalog.constants.ts). Kept as a named
// re-export here so existing importers of `OrganizationService`'s `SYSTEM_ORG_NAME`
// keep working. The system org is a REAL row with a REAL owner FK — chosen over a
// NULL `Collection.organizationId` because OLS already hit NULL-owner friction on
// the `labels` table, and the catalog access path (the collection-access resolver)
// assumes a non-null `organizationId`.
export { SYSTEM_ORG_NAME };

@Injectable()
export class OrganizationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Find-or-create the single platform organization that owns the `system:true`
   * reference catalogs (AgDR-LOCAL-0046 Stage 1). Idempotent: keyed on the reserved
   * {@link SYSTEM_ORG_NAME}, so repeated calls (seed re-runs, init) return the same
   * row. `createdById` is the bootstrap user the caller already holds (the seed's
   * admin) — `Organization.createdById` is a required FK, so the platform org gets a
   * real owner, never NULL. `type` is `AUTRE` (the catch-all): the platform org is
   * neither a university nor a company — it is the catalog custodian.
   */
  async getOrCreateSystemOrg(createdById: bigint): Promise<Organization> {
    const existing = await this.prisma.organization.findFirst({
      where: { name: SYSTEM_ORG_NAME },
    });
    if (existing) return existing;
    return this.prisma.organization.create({
      data: {
        name: SYSTEM_ORG_NAME,
        description: 'Platform-owned reference catalogs (read-only; fork to edit).',
        type: OrganizationType.AUTRE,
        createdById,
      },
    });
  }

  /**
   * AgDR-LOCAL-0042 — SITE_ADMIN manual PRO provisioning. Writes tier / discount
   * / paidUntil (the exact columns the future Stripe webhook (AgDR-0097) will
   * set) and journals the change as `billing.org.provisioned`. The audit write
   * is AWAITED (not fire-and-forget): a billing mutation that cannot be recorded
   * in the AgDR-0136 hash chain surfaces an error rather than committing a
   * silent, unauditable tier change — the control raw SQL / Prisma Studio
   * structurally cannot provide.
   */
  async provision(
    id: bigint,
    dto: ProvisionOrganizationDto,
    actorUserId: bigint,
  ): Promise<OrganizationWithSeats> {
    await this.findById(id); // 404 if the org does not exist
    await this.prisma.organization.update({
      where: { id },
      data: {
        tier: dto.tier,
        discount: dto.discount,
        paidUntil: dto.paidUntil ? new Date(dto.paidUntil) : null,
      },
    });
    await this.audit.record({
      actorId: actorUserId,
      actorType: 'user',
      action: 'billing.org.provisioned',
      targetType: 'organization',
      targetId: String(id),
      payload: { tier: dto.tier, discount: dto.discount, paidUntil: dto.paidUntil ?? null },
      organizationId: id, // the provisioned org — scope for the inspection review (#478)
    });
    return this.findById(id);
  }

  // ── Display-name enrichment (batched user lookups) ───────────────────────

  private async usersByIds(ids: bigint[]): Promise<
    Map<
      string,
      {
        firstName: string;
        lastName: string;
        email: string;
        avatarId: string | null;
      }
    >
  > {
    const unique = [...new Set(ids.map((id) => id.toString()))];
    if (unique.length === 0) return new Map();
    const users = await this.prisma.user.findMany({
      where: { id: { in: unique.map((id) => BigInt(id)) } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        avatarId: true,
      },
    });
    return new Map(users.map((u) => [u.id.toString(), u]));
  }

  private fullName(user?: { firstName: string; lastName: string } | null): string {
    return user ? `${user.firstName} ${user.lastName}`.trim() : '';
  }

  private async withCreatorName(
    orgs: (Omit<OrganizationWithSeats, 'createdByName'> & {
      createdByName?: string;
    })[],
  ): Promise<OrganizationWithSeats[]> {
    const byId = await this.usersByIds(orgs.map((o) => o.createdById));
    return orgs.map((o) => ({
      ...o,
      createdByName: this.fullName(byId.get(o.createdById.toString())),
    }));
  }

  private async enrichMembers(members: OrganizationMembership[]): Promise<EnrichedMember[]> {
    const userById = await this.usersByIds(members.map((m) => m.userId));
    const orgIds = [...new Set(members.map((m) => m.organizationId.toString()))];
    const orgs = await this.prisma.organization.findMany({
      where: { id: { in: orgIds.map((id) => BigInt(id)) } },
      select: { id: true, name: true },
    });
    const orgNameById = new Map(orgs.map((o) => [o.id.toString(), o.name]));
    return members.map((m) => {
      const u = userById.get(m.userId.toString());
      return {
        ...m,
        organizationName: orgNameById.get(m.organizationId.toString()) ?? '',
        userEmail: u?.email ?? '',
        userFullName: this.fullName(u),
        userAvatarId: u?.avatarId ?? null,
      };
    });
  }

  private async enrichSupervisions(
    supervisions: SupervisionRelationship[],
  ): Promise<EnrichedSupervision[]> {
    const byId = await this.usersByIds(
      supervisions.flatMap((s) => [s.supervisorId, s.superviseeId]),
    );
    return supervisions.map((s) => {
      const sup = byId.get(s.supervisorId.toString());
      const see = byId.get(s.superviseeId.toString());
      return {
        ...s,
        supervisorName: this.fullName(sup),
        supervisorAvatarId: sup?.avatarId ?? null,
        superviseeName: this.fullName(see),
        superviseeAvatarId: see?.avatarId ?? null,
      };
    });
  }

  async findAll(): Promise<OrganizationWithSeats[]> {
    const orgs = await this.prisma.organization.findMany({
      orderBy: { createdAt: 'desc' },
      include: ACTIVE_MEMBER_COUNT_INCLUDE,
    });
    return this.withCreatorName(orgs.map(toSeats));
  }

  async findAllForUser(userId: bigint): Promise<OrganizationWithSeats[]> {
    const orgs = await this.prisma.organization.findMany({
      where: {
        memberships: { some: { userId, status: MembershipStatus.ACTIVE } },
      },
      orderBy: { createdAt: 'desc' },
      include: ACTIVE_MEMBER_COUNT_INCLUDE,
    });
    return this.withCreatorName(orgs.map(toSeats));
  }

  async search(userId: bigint, query: string): Promise<OrganizationWithSeats[]> {
    const orgs = await this.prisma.organization.findMany({
      where: {
        name: { contains: query, mode: 'insensitive' },
        memberships: { some: { userId, status: MembershipStatus.ACTIVE } },
      },
      orderBy: { name: 'asc' },
      take: 20,
      include: ACTIVE_MEMBER_COUNT_INCLUDE,
    });
    return this.withCreatorName(orgs.map(toSeats));
  }

  async findById(id: bigint): Promise<OrganizationWithSeats> {
    const entry = await this.prisma.organization.findUnique({
      where: { id },
      include: ACTIVE_MEMBER_COUNT_INCLUDE,
    });
    if (!entry) {
      throw new NotFoundException(`Organization ${id} not found`);
    }
    const [enriched] = await this.withCreatorName([toSeats(entry)]);
    return enriched!;
  }

  async create(dto: CreateOrganizationDto, createdById: bigint): Promise<OrganizationWithSeats> {
    const owner = await this.prisma.user.findUnique({
      where: { email: dto.ownerEmail },
      select: { id: true },
    });
    if (!owner) {
      throw new NotFoundException(`No user with email ${dto.ownerEmail}`);
    }
    // AgDR-LOCAL-0006 — the org row and its owner membership must be created
    // atomically; a partial failure would leave an ownerless org violating the
    // "org must have an OWNER" invariant.
    const org = await this.prisma.$transaction(async (tx) => {
      const created = await tx.organization.create({
        data: {
          name: dto.name,
          description: dto.description ?? null,
          type: coerceEnum(OrganizationType, dto.type),
          website: dto.website ?? null,
          createdById,
        },
      });
      await tx.organizationMembership.create({
        data: {
          organizationId: created.id,
          userId: owner.id,
          role: OrganizationRole.OWNER,
          status: MembershipStatus.ACTIVE,
        },
      });
      return created;
    });
    const [enriched] = await this.withCreatorName([{ ...org, seatsUsed: 1, memberCount: 1 }]);
    return enriched!;
  }

  async update(
    id: bigint,
    dto: UpdateOrganizationDto,
    userId: bigint,
  ): Promise<OrganizationWithSeats> {
    await this.assertAdminOrOwner(id, userId);
    return this.findById(
      (
        await this.prisma.organization.update({
          where: { id },
          data: {
            name: dto.name,
            description: dto.description,
            type: coerceEnum(OrganizationType, dto.type),
            website: dto.website,
          },
        })
      ).id,
    );
  }

  async updateSeats(id: bigint, dto: UpdateSeatsDto): Promise<OrganizationWithSeats> {
    await this.findById(id);
    return this.findById(
      (
        await this.prisma.organization.update({
          where: { id },
          data: { seatsTotal: dto.seatsTotal ?? null },
        })
      ).id,
    );
  }

  async getMembers(orgId: bigint, requesterId: bigint): Promise<EnrichedMember[]> {
    await this.assertMembership(orgId, requesterId);
    const members = await this.prisma.organizationMembership.findMany({
      where: { organizationId: orgId },
      orderBy: { joinedAt: 'asc' },
    });
    return this.enrichMembers(members);
  }

  async addMember(
    orgId: bigint,
    email: string,
    role: string,
    requesterId: bigint,
  ): Promise<EnrichedMember> {
    await this.assertAdminOrOwner(orgId, requesterId);
    const org = await this.findById(orgId);
    // AgDR-LOCAL-0006 trip-wire (f) — the seat cap must count INVITED rows too,
    // otherwise N invites can be issued at cap and all activated past seatsTotal.
    if (org.seatsTotal !== null) {
      const committed = await this.prisma.organizationMembership.count({
        where: {
          organizationId: orgId,
          status: {
            in: [MembershipStatus.ACTIVE, MembershipStatus.INVITED],
          },
        },
      });
      if (committed >= org.seatsTotal) {
        throw new ForbiddenException(`Seat quota reached (${org.seatsTotal} seat(s) allocated)`);
      }
    }
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) {
      throw new NotFoundException(`No user with email ${email}`);
    }
    const newRole = coerceEnum(OrganizationRole, role) ?? OrganizationRole.MEMBER;
    // A REMOVED membership row is kept for audit (AgDR-LOCAL-0006); re-inviting
    // such a user must revive that row rather than hit the
    // @@unique([organizationId, userId]) constraint (P2002 → dead-end 409).
    const existing = await this.prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: user.id },
      },
    });
    let member: OrganizationMembership;
    if (existing?.status === MembershipStatus.REMOVED) {
      // Revive the audit-kept REMOVED row back to INVITED.
      member = await this.prisma.organizationMembership.update({
        where: { id: existing.id },
        data: { role: newRole, status: MembershipStatus.INVITED },
      });
    } else if (existing) {
      // An ACTIVE/INVITED membership already exists — a genuine duplicate.
      throw new ConflictException('This user is already a member of the organization');
    } else {
      member = await this.prisma.organizationMembership.create({
        data: {
          organizationId: orgId,
          userId: user.id,
          role: newRole,
          status: MembershipStatus.INVITED,
        },
      });
    }
    return (await this.enrichMembers([member]))[0]!;
  }

  async removeMember(orgId: bigint, membershipId: bigint, requesterId: bigint): Promise<void> {
    await this.assertAdminOrOwner(orgId, requesterId);
    const membership = await this.prisma.organizationMembership.findFirst({
      where: { id: membershipId, organizationId: orgId },
    });
    if (!membership) {
      throw new NotFoundException('Member not found');
    }
    if (membership.role === OrganizationRole.OWNER) {
      // AgDR-LOCAL-0006 — ownership may only be touched by an OWNER (an ADMIN must
      // not remove an OWNER), and the organization must keep at least one active
      // OWNER (mirrors the leaveOrganization invariant).
      const requester = await this.prisma.organizationMembership.findUnique({
        where: {
          organizationId_userId: { organizationId: orgId, userId: requesterId },
        },
      });
      if (requester?.role !== OrganizationRole.OWNER) {
        throw new ForbiddenException('Only an owner can remove an owner');
      }
      const owners = await this.prisma.organizationMembership.count({
        where: {
          organizationId: orgId,
          role: OrganizationRole.OWNER,
          status: MembershipStatus.ACTIVE,
        },
      });
      if (owners <= 1) {
        throw new ForbiddenException('The last owner cannot be removed');
      }
    }
    await this.prisma.organizationMembership.update({
      where: { id: membership.id },
      data: { status: MembershipStatus.REMOVED },
    });
  }

  async getSupervisions(orgId: bigint, requesterId: bigint): Promise<EnrichedSupervision[]> {
    await this.assertMembership(orgId, requesterId);
    const supervisions = await this.prisma.supervisionRelationship.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
    return this.enrichSupervisions(supervisions);
  }

  async createSupervision(
    orgId: bigint,
    supervisorId: bigint,
    superviseeId: bigint,
    requesterId: bigint,
  ): Promise<EnrichedSupervision> {
    await this.assertAdminOrOwner(orgId, requesterId);
    // AgDR-LOCAL-0006 §4 — the supervisor↔supervisee relationship is org-scoped:
    // both endpoints must be ACTIVE members of this org, and a user cannot
    // supervise themselves.
    if (supervisorId === superviseeId) {
      throw new BadRequestException('A user cannot supervise themselves');
    }
    const activeMembers = await this.prisma.organizationMembership.count({
      where: {
        organizationId: orgId,
        status: MembershipStatus.ACTIVE,
        userId: { in: [supervisorId, superviseeId] },
      },
    });
    if (activeMembers < 2) {
      throw new BadRequestException(
        'Both the supervisor and the supervisee must be active members of the organization',
      );
    }
    const supervision = await this.prisma.supervisionRelationship.create({
      data: {
        supervisorId,
        superviseeId,
        organizationId: orgId,
      },
    });
    return (await this.enrichSupervisions([supervision]))[0]!;
  }

  async deleteSupervision(
    orgId: bigint,
    supervisionId: bigint,
    requesterId: bigint,
  ): Promise<void> {
    await this.assertAdminOrOwner(orgId, requesterId);
    const rel = await this.prisma.supervisionRelationship.findFirst({
      where: { id: supervisionId, organizationId: orgId },
    });
    if (!rel) {
      throw new NotFoundException('Supervision relationship not found');
    }
    await this.prisma.supervisionRelationship.delete({
      where: { id: supervisionId },
    });
  }

  async assertMembership(orgId: bigint, userId: bigint): Promise<void> {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (membership?.status !== MembershipStatus.ACTIVE) {
      throw new ForbiddenException('You are not a member of this organization');
    }
  }

  private async assertAdminOrOwner(orgId: bigint, userId: bigint): Promise<void> {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (membership?.status !== MembershipStatus.ACTIVE) {
      throw new ForbiddenException('Only active members can perform this action');
    }
    if (membership.role !== OrganizationRole.OWNER && membership.role !== OrganizationRole.ADMIN) {
      throw new ForbiddenException('Only administrators or owners can perform this action');
    }
  }

  // ── Membership lifecycle ─────────────────────

  async updateMemberRole(
    orgId: bigint,
    membershipId: bigint,
    role: string,
    requesterId: bigint,
  ): Promise<EnrichedMember> {
    await this.assertAdminOrOwner(orgId, requesterId);
    const requester = await this.prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: requesterId },
      },
    });
    const membership = await this.prisma.organizationMembership.findFirst({
      where: { id: membershipId, organizationId: orgId },
    });
    if (!membership) {
      throw new NotFoundException('Member not found');
    }
    const newRole = coerceEnum(OrganizationRole, role) ?? membership.role;
    // Ownership is transferable only by an OWNER (AgDR-LOCAL-0006): an ADMIN must
    // not grant the OWNER role (self-promotion) nor demote an existing OWNER.
    const touchesOwnership =
      newRole === OrganizationRole.OWNER || membership.role === OrganizationRole.OWNER;
    if (touchesOwnership && requester?.role !== OrganizationRole.OWNER) {
      throw new ForbiddenException('Only an owner can transfer or revoke ownership');
    }
    // The organization must keep at least one active OWNER.
    if (membership.role === OrganizationRole.OWNER && newRole !== OrganizationRole.OWNER) {
      const owners = await this.prisma.organizationMembership.count({
        where: {
          organizationId: orgId,
          role: OrganizationRole.OWNER,
          status: MembershipStatus.ACTIVE,
        },
      });
      if (owners <= 1) {
        throw new ForbiddenException('The last owner role cannot be removed');
      }
    }
    const updated = await this.prisma.organizationMembership.update({
      where: { id: membershipId },
      data: { role: newRole },
    });
    return (await this.enrichMembers([updated]))[0]!;
  }

  async acceptInvitation(orgId: bigint, userId: bigint): Promise<EnrichedMember> {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (!membership || membership.status === MembershipStatus.REMOVED) {
      throw new NotFoundException('Invitation not found');
    }
    const updated = await this.prisma.organizationMembership.update({
      where: { id: membership.id },
      data: { status: MembershipStatus.ACTIVE },
    });
    return (await this.enrichMembers([updated]))[0]!;
  }

  async leaveOrganization(orgId: bigint, userId: bigint): Promise<void> {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (!membership) {
      throw new NotFoundException('Member not found');
    }
    // The last active OWNER cannot leave (the organization would be orphaned).
    if (membership.role === OrganizationRole.OWNER) {
      const owners = await this.prisma.organizationMembership.count({
        where: {
          organizationId: orgId,
          role: OrganizationRole.OWNER,
          status: MembershipStatus.ACTIVE,
        },
      });
      if (owners <= 1) {
        throw new ForbiddenException('The last owner cannot leave the organization');
      }
    }
    await this.prisma.organizationMembership.update({
      where: { id: membership.id },
      data: { status: MembershipStatus.REMOVED },
    });
  }

  async delete(orgId: bigint, requesterId: bigint): Promise<void> {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: requesterId },
      },
    });
    if (
      membership?.status !== MembershipStatus.ACTIVE ||
      membership.role !== OrganizationRole.OWNER
    ) {
      throw new ForbiddenException('Only an owner can delete the organization');
    }
    await this.prisma.organization.delete({ where: { id: orgId } });
  }

  // ── My supervisions ──────────────────────────

  async getMySupervisees(orgId: bigint, userId: bigint): Promise<EnrichedSupervision[]> {
    await this.assertMembership(orgId, userId);
    const supervisions = await this.prisma.supervisionRelationship.findMany({
      where: { organizationId: orgId, supervisorId: userId },
      orderBy: { createdAt: 'desc' },
    });
    return this.enrichSupervisions(supervisions);
  }

  async getMySupervisors(orgId: bigint, userId: bigint): Promise<EnrichedSupervision[]> {
    await this.assertMembership(orgId, userId);
    const supervisions = await this.prisma.supervisionRelationship.findMany({
      where: { organizationId: orgId, superviseeId: userId },
      orderBy: { createdAt: 'desc' },
    });
    return this.enrichSupervisions(supervisions);
  }
}
