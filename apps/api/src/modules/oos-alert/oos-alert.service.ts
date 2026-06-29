import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { OutOfSpecAlert, Prisma } from '@prisma/client';
import { OosStatus } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { CreateOosAlertDto } from './dto/create-oos-alert.dto';
import { UpdateOosAlertDto } from './dto/update-oos-alert.dto';

@Injectable()
export class OosAlertService extends BaseCollectionService {
  // Canonical morph-map entity slug (LOCAL-0008 / AgDR-0231) — the audit projection key.
  protected readonly entityType = 'oos-alert';
  protected get delegate(): CollectionDelegate {
    return this.prisma.outOfSpecAlert;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    audit: AuditService,
  ) {
    super(audit);
  }

  async findAllByOwner(organizationId: bigint): Promise<OutOfSpecAlert[]> {
    return this.prisma.outOfSpecAlert.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { detectedAt: 'desc' },
    });
  }

  async findPagedByOwner(
    organizationId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: OutOfSpecAlert[]; totalElements: number }> {
    const where: Prisma.OutOfSpecAlertWhereInput = {
      organizationId,
      deletedAt: null,
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.outOfSpecAlert.findMany({
        where,
        orderBy: { detectedAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.outOfSpecAlert.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint): Promise<OutOfSpecAlert> {
    const entry = await this.prisma.outOfSpecAlert.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`OutOfSpecAlert ${id} not found`);
    }
    return entry;
  }

  async create(
    dto: CreateOosAlertDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<OutOfSpecAlert> {
    const created = await this.prisma.outOfSpecAlert.create({
      data: {
        sourceModule: dto.sourceModule,
        entityId: BigInt(dto.entityId),
        parameter: dto.parameter,
        expectedMin: dto.expectedMin ?? null,
        expectedMax: dto.expectedMax ?? null,
        actualValue: dto.actualValue,
        status: OosStatus.OPEN,
        investigationNotes: dto.investigationNotes ?? null,
        detectedAt: new Date(dto.detectedAt),
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(created.id));
    await this.notifyManagers(created, organizationId, userId);
    return created;
  }

  /**
   * Fan a newly raised OOS alert out to the org's managers (OWNER / ADMIN
   * active members), excluding the raiser. Routed through the canonical
   * NotificationService writer (#626); client localizes from `type` + `metadata`.
   */
  private async notifyManagers(
    alert: OutOfSpecAlert,
    organizationId: bigint,
    raisedById: bigint,
  ): Promise<void> {
    const managers = await this.prisma.organizationMembership.findMany({
      where: {
        organizationId,
        status: 'ACTIVE',
        role: { in: ['OWNER', 'ADMIN'] },
        userId: { not: raisedById },
      },
      select: { userId: true },
    });
    await this.notifications.createMany(
      managers.map((m) => m.userId),
      {
        type: 'OOS_ALERT_RAISED',
        title: `Out-of-spec alert raised on ${alert.parameter}`,
        message: alert.investigationNotes,
        metadata: { parameter: alert.parameter },
        actionUrl: `/lab/oos-alert?id=${alert.id}`,
      },
    );
  }

  async update(
    id: bigint,
    dto: UpdateOosAlertDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<OutOfSpecAlert> {
    await this.findById(id, organizationId);
    const updated = await this.prisma.outOfSpecAlert.update({
      where: { id },
      data: {
        parameter: dto.parameter,
        expectedMin: dto.expectedMin,
        expectedMax: dto.expectedMax,
        actualValue: dto.actualValue,
        investigationNotes: dto.investigationNotes,
      },
    });
    // AgDR-LOCAL-0032 §3 — update is part of the required entity-grained trail
    // (mirrors create/delete/restore); for an ISO-flavoured OOS record
    // (AgDR-LOCAL-0010) the mutation must be projectable per (entityType, entityId).
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async investigate(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
    notes?: string,
  ): Promise<OutOfSpecAlert> {
    const entry = await this.findById(id, organizationId);
    if (entry.status !== OosStatus.OPEN) {
      throw new BadRequestException(
        `Cannot move to INVESTIGATED: current status is ${entry.status}`,
      );
    }
    const investigated = await this.prisma.outOfSpecAlert.update({
      where: { id },
      data: {
        status: OosStatus.INVESTIGATED,
        investigationNotes: notes ?? entry.investigationNotes,
      },
    });
    // AgDR-LOCAL-0032 §3 / AgDR-LOCAL-0010 trip-wire (a): the lifecycle
    // transition is precisely the event the entity-grained audit trail should show.
    await this.recordActivity('investigate', userId, String(id));
    return investigated;
  }

  async resolve(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
    resolvedBy: string,
    notes?: string,
  ): Promise<OutOfSpecAlert> {
    const entry = await this.findById(id, organizationId);
    if (entry.status !== OosStatus.INVESTIGATED) {
      throw new BadRequestException(
        `Cannot resolve: current status is ${entry.status}, must be INVESTIGATED`,
      );
    }
    const resolved = await this.prisma.outOfSpecAlert.update({
      where: { id },
      data: {
        status: OosStatus.RESOLVED,
        resolvedBy,
        resolvedAt: new Date(),
        investigationNotes: notes ?? entry.investigationNotes,
      },
    });
    // AgDR-LOCAL-0032 §3 / AgDR-LOCAL-0010 trip-wire (a): the resolution
    // transition is an auditable lifecycle event of the OOS record.
    await this.recordActivity('resolve', userId, String(id));
    return resolved;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findById(id, organizationId);
    await this.prisma.outOfSpecAlert.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  // batchDelete / batchRestore inherited from BaseCollectionService (org-scoped,
  // emits the entity-grained audit row — AgDR-LOCAL-0032 §3 / AgDR-0231).

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<OutOfSpecAlert> {
    const entry = await this.prisma.outOfSpecAlert.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`OutOfSpecAlert ${id} not found`);
    }
    const restored = await this.prisma.outOfSpecAlert.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  async search(organizationId: bigint, query: string): Promise<OutOfSpecAlert[]> {
    const where = this.buildSearchWhere(organizationId, query);
    return this.prisma.outOfSpecAlert.findMany({
      where,
      orderBy: { detectedAt: 'desc' },
    });
  }

  async searchPaged(
    organizationId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: OutOfSpecAlert[]; totalElements: number }> {
    const where = this.buildSearchWhere(organizationId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.outOfSpecAlert.findMany({
        where,
        orderBy: { detectedAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.outOfSpecAlert.count({ where }),
    ]);
    return { content, totalElements };
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.outOfSpecAlert.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { detectedAt: 'desc' },
    });

    const header =
      'id,sourceModule,entityId,parameter,expectedMin,expectedMax,actualValue,status,investigationNotes,resolvedBy,resolvedAt,detectedAt,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.sourceModule),
        e.entityId.toString(),
        escapeCsvCell(e.parameter),
        e.expectedMin?.toString() ?? '',
        e.expectedMax?.toString() ?? '',
        e.actualValue.toString(),
        e.status,
        escapeCsvCell(e.investigationNotes ?? ''),
        escapeCsvCell(e.resolvedBy ?? ''),
        e.resolvedAt?.toISOString() ?? '',
        e.detectedAt.toISOString(),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }

  private buildSearchWhere(organizationId: bigint, query: string): Prisma.OutOfSpecAlertWhereInput {
    return {
      organizationId,
      deletedAt: null,
      OR: [
        { sourceModule: { contains: query, mode: 'insensitive' } },
        { parameter: { contains: query, mode: 'insensitive' } },
        { investigationNotes: { contains: query, mode: 'insensitive' } },
        { resolvedBy: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
