import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, QualityValidation } from '@prisma/client';
import { ValidationStatus } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { SignChallengeDto } from '../signatures/dto/sign-challenge.dto';
import { SignatureService } from '../signatures/signature.service';
import { CreateValidationDto } from './dto/create-validation.dto';
import { UpdateValidationDto } from './dto/update-validation.dto';

@Injectable()
export class ValidationService extends BaseCollectionService {
  // Canonical morph-map entity slug (LOCAL-0008 / AgDR-0231) — the audit projection key.
  protected readonly entityType = 'validation';
  protected get delegate(): CollectionDelegate {
    return this.prisma.qualityValidation;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    audit: AuditService,
    private readonly signatures: SignatureService,
  ) {
    super(audit);
  }

  async findAllByOwner(organizationId: bigint): Promise<QualityValidation[]> {
    return this.prisma.qualityValidation.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    organizationId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: QualityValidation[]; totalElements: number }> {
    const where: Prisma.QualityValidationWhereInput = {
      organizationId,
      deletedAt: null,
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.qualityValidation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.qualityValidation.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint): Promise<QualityValidation> {
    const entry = await this.prisma.qualityValidation.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`QualityValidation ${id} not found`);
    }
    return entry;
  }

  async create(
    dto: CreateValidationDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<QualityValidation> {
    const created = await this.prisma.qualityValidation.create({
      data: {
        sourceModule: dto.sourceModule,
        entityId: BigInt(dto.entityId),
        status: ValidationStatus.PENDING,
        submittedBy: dto.submittedBy,
        comments: dto.comments ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateValidationDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<QualityValidation> {
    await this.findById(id, organizationId);
    const updated = await this.prisma.qualityValidation.update({
      where: { id },
      data: {
        comments: dto.comments,
      },
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async approve(
    id: bigint,
    organizationId: bigint,
    approverId: bigint,
    validatedBy: string,
    comments?: string,
  ): Promise<QualityValidation> {
    const entry = await this.findById(id, organizationId);
    if (entry.createdById === approverId) {
      throw new ForbiddenException('Cannot approve your own validation request');
    }
    if (entry.status !== ValidationStatus.PENDING) {
      throw new BadRequestException(
        `Cannot approve: current status is ${entry.status}, must be PENDING`,
      );
    }
    const approved = await this.prisma.qualityValidation.update({
      where: { id },
      data: {
        status: ValidationStatus.APPROVED,
        validatedBy,
        validatedAt: new Date(),
        comments: comments ?? entry.comments,
      },
    });
    await this.recordActivity('approve', approverId, String(id));
    // Notify the requester (the creator of the validation request) that their
    // submission was approved. Routed through the canonical NotificationService
    // writer (#626); client localizes from `type` + `metadata`.
    if (entry.createdById !== null) {
      await this.notifications.create(entry.createdById, {
        type: 'VALIDATION_APPROVED',
        title: `Validation approved by ${validatedBy}`,
        metadata: { validatedBy },
        actionUrl: `/lab/validation?id=${id}`,
      });
    }
    return approved;
  }

  /**
   * Approve a quality validation with a re-authentication challenge (AgDR-LOCAL-0039 /
   * #477). The approver is RE-AUTHENTICATED at sign time (21 CFR Part 11 §11.200), an
   * immutable SignatureManifest (meaning=APPROVED, §11.50) is written + journaled, then
   * the validation flips PENDING→APPROVED. Four-eyes (not the requester); failed re-auth
   * aborts with no state change.
   */
  async signValidation(
    id: bigint,
    organizationId: bigint,
    signerUserId: bigint,
    dto: SignChallengeDto,
  ): Promise<QualityValidation> {
    const entry = await this.findById(id, organizationId);
    if (entry.createdById !== null && entry.createdById === signerUserId) {
      throw new ForbiddenException('Cannot approve your own validation request (four-eyes rule).');
    }
    if (entry.status !== ValidationStatus.PENDING) {
      throw new BadRequestException(`Cannot approve: status is ${entry.status}, must be PENDING`);
    }
    const recordContent = JSON.stringify({
      id: Number(entry.id),
      sourceModule: entry.sourceModule,
      entityId: Number(entry.entityId),
      comments: entry.comments,
    });
    await this.signatures.sign({
      signerUserId,
      organizationId,
      recordType: 'QualityValidation',
      recordId: entry.id,
      recordContent,
      meaning: 'APPROVED',
      reauth: { method: dto.reauthMethod, credential: dto.reauthCredential },
    });
    return this.prisma.qualityValidation.update({
      where: { id: entry.id },
      data: { status: ValidationStatus.APPROVED, validatedAt: new Date() },
    });
  }

  async reject(
    id: bigint,
    organizationId: bigint,
    approverId: bigint,
    validatedBy: string,
    comments?: string,
  ): Promise<QualityValidation> {
    const entry = await this.findById(id, organizationId);
    if (entry.createdById === approverId) {
      throw new ForbiddenException('Cannot reject your own validation request');
    }
    if (entry.status !== ValidationStatus.PENDING) {
      throw new BadRequestException(
        `Cannot reject: current status is ${entry.status}, must be PENDING`,
      );
    }
    const rejected = await this.prisma.qualityValidation.update({
      where: { id },
      data: {
        status: ValidationStatus.REJECTED,
        validatedBy,
        validatedAt: new Date(),
        comments: comments ?? entry.comments,
      },
    });
    await this.recordActivity('reject', approverId, String(id));
    // Notify the requester that their submission was rejected (same clear
    // recipient as approve: the request creator). #626.
    if (entry.createdById !== null) {
      await this.notifications.create(entry.createdById, {
        type: 'VALIDATION_REJECTED',
        title: `Validation rejected by ${validatedBy}`,
        message: comments ?? entry.comments,
        metadata: { validatedBy },
        actionUrl: `/lab/validation?id=${id}`,
      });
    }
    return rejected;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findById(id, organizationId);
    await this.prisma.qualityValidation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  // batchDelete / batchRestore inherited from BaseCollectionService (org-scoped,
  // emits the entity-grained audit row — AgDR-LOCAL-0032 §3 / AgDR-0231).

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<QualityValidation> {
    const entry = await this.prisma.qualityValidation.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`QualityValidation ${id} not found`);
    }
    const restored = await this.prisma.qualityValidation.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  async search(organizationId: bigint, query: string): Promise<QualityValidation[]> {
    const where = this.buildSearchWhere(organizationId, query);
    return this.prisma.qualityValidation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchPaged(
    organizationId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: QualityValidation[]; totalElements: number }> {
    const where = this.buildSearchWhere(organizationId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.qualityValidation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.qualityValidation.count({ where }),
    ]);
    return { content, totalElements };
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.qualityValidation.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const header =
      'id,sourceModule,entityId,status,submittedBy,validatedBy,validatedAt,comments,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.sourceModule),
        e.entityId.toString(),
        e.status,
        escapeCsvCell(e.submittedBy),
        escapeCsvCell(e.validatedBy ?? ''),
        e.validatedAt?.toISOString() ?? '',
        escapeCsvCell(e.comments ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }

  private buildSearchWhere(
    organizationId: bigint,
    query: string,
  ): Prisma.QualityValidationWhereInput {
    return {
      organizationId,
      deletedAt: null,
      OR: [
        { sourceModule: { contains: query, mode: 'insensitive' } },
        { submittedBy: { contains: query, mode: 'insensitive' } },
        { validatedBy: { contains: query, mode: 'insensitive' } },
        { comments: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
