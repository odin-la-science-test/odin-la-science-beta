import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Meeting, Prisma } from '@prisma/client';
import { MeetingStatus } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { resolveOptionalBigInt, resolveOptionalDate } from '../../common/coerce-optional';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  ownerOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';

@Injectable()
export class MeetingService extends BaseCollectionService {
  protected readonly entityType = 'meeting';
  // Personal module (AgDR-LOCAL-0038): the model is owner-scoped, not org-owned,
  // so the base bulk operations scope by `ownerId`.
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.meeting;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'meeting';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  /**
   * Owner-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner caller may mutate a record filed into a collection they can edit.
   * One extra query only on the fallback path.
   */
  private async findEditable(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<Meeting> {
    const entry = await this.prisma.meeting.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return entry;
    const shared = await this.prisma.meeting.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Meeting ${id} not found`);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    userId: bigint,
    orgIds: bigint[],
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(
      BigInt(collectionId),
      userId,
      orgIds,
    );
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  async findAllByOwner(ownerId: bigint, orgIds: bigint[]): Promise<Meeting[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return this.prisma.meeting.findMany({
      where: { deletedAt: null, AND: [ownerOrCollectionScope(ownerId, viewable)] },
      orderBy: { date: 'desc' },
    });
  }

  /**
   * Resolve user ids -> "First Last" display names in a single query (organizer
   * + participants live as bigint FKs on the meeting; the response DTO exposes
   * the joined names). Batched to avoid N+1 across a meeting list.
   */
  async resolveUserNames(userIds: bigint[]): Promise<Map<string, string>> {
    const unique = [...new Map(userIds.map((id) => [id.toString(), id])).values()];
    if (unique.length === 0) return new Map();
    const users = await this.prisma.user.findMany({
      where: { id: { in: unique } },
      select: { id: true, firstName: true, lastName: true },
    });
    return new Map(users.map((u) => [u.id.toString(), `${u.firstName} ${u.lastName}`.trim()]));
  }

  async findPagedByOwner(
    ownerId: bigint,
    orgIds: bigint[],
    page: number,
    size: number,
  ): Promise<{ content: Meeting[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const where: Prisma.MeetingWhereInput = {
      deletedAt: null,
      AND: [ownerOrCollectionScope(ownerId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.meeting.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.meeting.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<Meeting> {
    const entry = await this.prisma.meeting.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (entry) return entry;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.meeting.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Meeting ${id} not found`);
  }

  async create(dto: CreateMeetingDto, ownerId: bigint, orgIds: bigint[]): Promise<Meeting> {
    await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
    const created = await this.prisma.meeting.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        date: new Date(dto.date),
        startTime: new Date(dto.startTime),
        endTime: dto.endTime ? new Date(dto.endTime) : null,
        duration: dto.duration ?? null,
        location: dto.location ?? null,
        organizerId: ownerId,
        participantIds: dto.participantIds?.map(BigInt) ?? [],
        status: dto.status ?? MeetingStatus.SCHEDULED,
        notes: dto.notes ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        ownerId,
      },
    });
    await this.recordActivity('create', ownerId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateMeetingDto,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<Meeting> {
    await this.findEditable(id, ownerId, orgIds);
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
    }

    const organizerId = dto.organizerId === undefined ? undefined : BigInt(dto.organizerId);

    const updated = await this.prisma.meeting.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        date: dto.date ? new Date(dto.date) : undefined,
        startTime: dto.startTime ? new Date(dto.startTime) : undefined,
        endTime: resolveOptionalDate(dto.endTime),
        duration: dto.duration,
        location: dto.location,
        organizerId,
        participantIds: dto.participantIds?.map(BigInt),
        status: dto.status,
        notes: dto.notes,
        collectionId: resolveOptionalBigInt(dto.collectionId),
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async delete(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<void> {
    await this.findEditable(id, ownerId, orgIds);
    await this.prisma.meeting.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  async restore(id: bigint, ownerId: bigint): Promise<Meeting> {
    const entry = await this.prisma.meeting.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Deleted meeting ${id} not found`);
    }
    const restored = await this.prisma.meeting.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return restored;
  }

  async search(ownerId: bigint, orgIds: bigint[], query: string): Promise<Meeting[]> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    return this.prisma.meeting.findMany({
      where,
      orderBy: { date: 'desc' },
    });
  }

  async searchPaged(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: Meeting[]; totalElements: number }> {
    const where = await this.buildSearchWhere(ownerId, orgIds, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.meeting.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.meeting.count({ where }),
    ]);
    return { content, totalElements };
  }

  private async buildSearchWhere(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
  ): Promise<Prisma.MeetingWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        ownerOrCollectionScope(ownerId, viewable),
        {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { location: { contains: query, mode: 'insensitive' } },
            { notes: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async exportCsv(ownerId: bigint): Promise<string> {
    const entries = await this.prisma.meeting.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { date: 'desc' },
    });

    const header =
      'id,title,description,date,startTime,endTime,duration,location,status,notes,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.title),
        escapeCsvCell(e.description ?? ''),
        e.date.toISOString(),
        e.startTime.toISOString(),
        e.endTime ? e.endTime.toISOString() : '',
        e.duration === null ? '' : e.duration.toString(),
        escapeCsvCell(e.location ?? ''),
        escapeCsvCell(e.status),
        escapeCsvCell(e.notes ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
