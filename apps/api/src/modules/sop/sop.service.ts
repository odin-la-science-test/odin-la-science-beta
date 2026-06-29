import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Prisma, SopStatus, type StandardProcedure } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  orgOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { SignChallengeDto } from '../signatures/dto/sign-challenge.dto';
import { SignatureService } from '../signatures/signature.service';
import { CreateStandardProcedureDto } from './dto/create-sop.dto';
import {
  ApproveSopDto,
  UpdateSopStatusDto,
  UpdateStandardProcedureDto,
} from './dto/update-sop.dto';

// AgDR-LOCAL-0010 — SOP lifecycle DRAFT → ACTIVE → ARCHIVED (ISO 9001 / ICH).
// A SOP is born DRAFT; ACTIVE is reached only through the four-eyes approve()
// path; ARCHIVED retires it. Pulling an ACTIVE/ARCHIVED SOP back to DRAFT
// restarts the revision cycle (the AgDR's manual supersession path). Any other
// jump (DRAFT→ARCHIVED skip, direct ARCHIVED→ACTIVE) is rejected.
const ALLOWED_SOP_TRANSITIONS: Record<SopStatus, readonly SopStatus[]> = {
  [SopStatus.DRAFT]: [SopStatus.ACTIVE],
  [SopStatus.ACTIVE]: [SopStatus.ARCHIVED, SopStatus.DRAFT],
  [SopStatus.ARCHIVED]: [SopStatus.DRAFT],
};

function assertSopTransition(from: SopStatus, to: SopStatus): void {
  if (from === to) return;
  if (!ALLOWED_SOP_TRANSITIONS[from].includes(to)) {
    throw new BadRequestException(`Invalid SOP status transition: ${from} → ${to}`);
  }
}

@Injectable()
export class SopService extends BaseCollectionService {
  protected readonly entityType = 'sop-procedure';
  protected get delegate(): CollectionDelegate {
    return this.prisma.standardProcedure;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'sop';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
    private readonly signatures: SignatureService,
  ) {
    super(audit);
  }

  /**
   * Org-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner-org caller may mutate a record filed into a collection they can
   * edit. One extra query only on the fallback path.
   */
  private async findEditable(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<StandardProcedure> {
    const entry = await this.prisma.standardProcedure.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (entry) return entry;
    const shared = await this.prisma.standardProcedure.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Procedure ${id} not found`);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(BigInt(collectionId), userId, [
      organizationId,
    ]);
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  async findAllByOwner(organizationId: bigint, userId: bigint): Promise<StandardProcedure[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.standardProcedure.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: StandardProcedure[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.StandardProcedureWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.standardProcedure.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.standardProcedure.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<StandardProcedure> {
    const entry = await this.prisma.standardProcedure.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (entry) return entry;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.standardProcedure.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Procedure ${id} not found`);
  }

  async create(
    dto: CreateStandardProcedureDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<StandardProcedure> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const created = await this.prisma.standardProcedure.create({
      data: {
        title: dto.title,
        version: dto.version,
        content: dto.content ?? null,
        category: dto.category ?? null,
        // AgDR-LOCAL-0010 — a SOP is always born DRAFT; ACTIVE is only reachable
        // through the four-eyes approve() path, never at creation time.
        status: SopStatus.DRAFT,
        effectiveDate: dto.effectiveDate ? new Date(dto.effectiveDate) : null,
        reviewDate: dto.reviewDate ? new Date(dto.reviewDate) : null,
        tags: dto.tags ?? null,
        notes: dto.notes ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateStandardProcedureDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<StandardProcedure> {
    await this.findEditable(id, organizationId, userId);
    let collectionId: bigint | null | undefined;
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
      collectionId = dto.collectionId ? BigInt(dto.collectionId) : null;
    }
    const updated = await this.prisma.standardProcedure.update({
      where: { id },
      data: {
        title: dto.title,
        version: dto.version,
        content: dto.content,
        category: dto.category,
        effectiveDate: dto.effectiveDate ? new Date(dto.effectiveDate) : undefined,
        reviewDate: dto.reviewDate ? new Date(dto.reviewDate) : undefined,
        tags: dto.tags,
        notes: dto.notes,
        collectionId,
      },
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async updateStatus(
    id: bigint,
    dto: UpdateSopStatusDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<StandardProcedure> {
    const current = await this.findEditable(id, organizationId, userId);
    assertSopTransition(current.status, dto.status);
    const updated = await this.prisma.standardProcedure.update({
      where: { id },
      data: { status: dto.status },
    });
    await this.recordActivity('updateStatus', userId, String(id));
    return updated;
  }

  /** True when the acting user is an ACTIVE member of the SOP's owning org
   * (AgDR-LOCAL-0006 / AgDR-LOCAL-0038). Fail-close: false when no membership. */
  private async isOrgMember(userId: bigint, organizationId: bigint): Promise<boolean> {
    const membership = await this.prisma.organizationMembership.findFirst({
      where: { userId, organizationId, status: 'ACTIVE' },
      select: { id: true },
    });
    return membership !== null;
  }

  async approve(
    id: bigint,
    dto: ApproveSopDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<StandardProcedure> {
    const sop = await this.prisma.standardProcedure.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!sop) {
      throw new NotFoundException(`Procedure ${id} not found`);
    }
    if (sop.createdById === userId) {
      // Four-eyes authorization rule (not a payload-schema error): mirror the
      // sibling QualityValidation.approve, which rejects self-approval with 403
      // ForbiddenException. Same conceptual rule → same HTTP semantics (#458).
      throw new ForbiddenException('An author cannot approve their own procedure');
    }
    // AgDR-LOCAL-0010 — approval is the DRAFT → ACTIVE gate; an already-ACTIVE or
    // ARCHIVED SOP cannot be (re-)approved into ACTIVE.
    if (sop.status !== SopStatus.DRAFT) {
      throw new BadRequestException(
        `Only a DRAFT procedure can be approved (current status: ${sop.status})`,
      );
    }
    // #247 — approve() was not owner/org-scoped, so any pro-tier user could flip
    // ANY other user's SOP to ACTIVE (cross-tenant BOLA). OLS has no supervisor
    // role model, but four-eyes approval needs a second AUTHORIZED party; the
    // existing authz boundary is the organization (AgDR-LOCAL-0006). Require the
    // approver to be an ACTIVE member of the SOP's owning org (fail-close).
    if (!(await this.isOrgMember(userId, organizationId))) {
      throw new ForbiddenException(
        'Only a member of the same organization may approve this procedure',
      );
    }
    const approved = await this.prisma.standardProcedure.update({
      where: { id },
      data: {
        approvedBy: dto.approvedBy,
        approvedAt: new Date(),
        status: 'ACTIVE',
      },
    });
    await this.recordActivity('approve', userId, String(id));
    return approved;
  }

  /**
   * Approve a SOP with a re-authentication challenge (AgDR-LOCAL-0039 / #477). Unlike
   * the legacy honor-system approve() (free-text approvedBy), the approver is
   * RE-AUTHENTICATED at sign time (21 CFR Part 11 §11.200), an immutable
   * SignatureManifest (meaning=APPROVED, §11.50) is written + journaled, then the SOP
   * flips DRAFT→ACTIVE. Four-eyes (a non-creator only); failed re-auth aborts with no
   * state change.
   */
  async signProcedure(
    id: bigint,
    organizationId: bigint,
    signerUserId: bigint,
    dto: SignChallengeDto,
  ): Promise<StandardProcedure> {
    const sop = await this.findEditable(id, organizationId, signerUserId);
    if (sop.createdById !== null && sop.createdById === signerUserId) {
      throw new ForbiddenException('Cannot approve your own SOP (four-eyes rule).');
    }
    if (sop.status !== SopStatus.DRAFT) {
      throw new BadRequestException(`Cannot approve: status is ${sop.status}, must be DRAFT`);
    }
    const recordContent = JSON.stringify({
      id: Number(sop.id),
      title: sop.title,
      version: sop.version,
      content: sop.content,
    });
    await this.signatures.sign({
      signerUserId,
      organizationId,
      recordType: 'StandardProcedure',
      recordId: sop.id,
      recordContent,
      meaning: 'APPROVED',
      reauth: { method: dto.reauthMethod, credential: dto.reauthCredential },
    });
    return this.prisma.standardProcedure.update({
      where: { id: sop.id },
      data: { status: SopStatus.ACTIVE, approvedAt: new Date() },
    });
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.standardProcedure.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<StandardProcedure> {
    const entry = await this.prisma.standardProcedure.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Procedure ${id} not found`);
    }
    const restored = await this.prisma.standardProcedure.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  async search(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<StandardProcedure[]> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    return this.prisma.standardProcedure.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchPaged(
    organizationId: bigint,
    userId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: StandardProcedure[]; totalElements: number }> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.standardProcedure.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.standardProcedure.count({ where }),
    ]);
    return { content, totalElements };
  }

  private async buildSearchWhere(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Prisma.StandardProcedureWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        orgOrCollectionScope(organizationId, viewable),
        {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { content: { contains: query, mode: 'insensitive' } },
            { category: { contains: query, mode: 'insensitive' } },
            { tags: { contains: query, mode: 'insensitive' } },
            { notes: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.standardProcedure.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const header =
      'id,title,version,category,status,approvedBy,approvedAt,effectiveDate,reviewDate,tags,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.title),
        escapeCsvCell(e.version),
        escapeCsvCell(e.category ?? ''),
        escapeCsvCell(e.status),
        escapeCsvCell(e.approvedBy ?? ''),
        e.approvedAt ? e.approvedAt.toISOString() : '',
        e.effectiveDate ? e.effectiveDate.toISOString() : '',
        e.reviewDate ? e.reviewDate.toISOString() : '',
        escapeCsvCell(e.tags ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
