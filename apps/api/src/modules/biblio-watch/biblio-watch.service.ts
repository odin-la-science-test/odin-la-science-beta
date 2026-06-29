import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, WatchAlert } from '@prisma/client';
import { WatchFrequency } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { coerceEnum } from '../../common/coerce-enum';
import { resolveOptionalBigInt } from '../../common/coerce-optional';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  ownerOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateWatchAlertDto } from './dto/create-watch-alert.dto';
import { UpdateWatchAlertDto } from './dto/update-watch-alert.dto';

@Injectable()
export class BiblioWatchService extends BaseCollectionService {
  protected readonly entityType = 'biblio-watch';
  // Personal module (AgDR-LOCAL-0038): the model is owner-scoped, not org-owned,
  // so the base bulk operations scope by `ownerId`.
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.watchAlert;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'biblio-watch';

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
  private async findEditable(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<WatchAlert> {
    const alert = await this.prisma.watchAlert.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (alert) return alert;
    const shared = await this.prisma.watchAlert.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Watch alert ${id} not found`);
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

  async findPaged(
    ownerId: bigint,
    orgIds: bigint[],
    page: number,
    size: number,
  ): Promise<{ content: WatchAlert[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const where: Prisma.WatchAlertWhereInput = {
      deletedAt: null,
      AND: [ownerOrCollectionScope(ownerId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.watchAlert.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.watchAlert.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<WatchAlert> {
    const alert = await this.prisma.watchAlert.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (alert) return alert;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.watchAlert.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, ownerId, orgIds))
    ) {
      return shared;
    }
    throw new NotFoundException(`Watch alert ${id} not found`);
  }

  async searchPaged(
    ownerId: bigint,
    orgIds: bigint[],
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: WatchAlert[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      ownerId,
      orgIds,
      this.moduleKey,
    );
    const where: Prisma.WatchAlertWhereInput = {
      deletedAt: null,
      name: { contains: query, mode: 'insensitive' },
      AND: [ownerOrCollectionScope(ownerId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.watchAlert.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.watchAlert.count({ where }),
    ]);
    return { content, totalElements };
  }

  async create(dto: CreateWatchAlertDto, ownerId: bigint, orgIds: bigint[]): Promise<WatchAlert> {
    await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
    const created = await this.prisma.watchAlert.create({
      data: {
        name: dto.name,
        keywords: dto.keywords,
        sources: dto.sources ?? [],
        frequency: coerceEnum(WatchFrequency, dto.frequency) ?? 'WEEKLY',
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        ownerId,
      },
    });
    await this.recordActivity('create', ownerId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateWatchAlertDto,
    ownerId: bigint,
    orgIds: bigint[],
  ): Promise<WatchAlert> {
    await this.findEditable(id, ownerId, orgIds);
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, ownerId, orgIds);
    }
    const updated = await this.prisma.watchAlert.update({
      where: { id },
      data: {
        name: dto.name,
        keywords: dto.keywords,
        sources: dto.sources,
        frequency: coerceEnum(WatchFrequency, dto.frequency),
        collectionId: resolveOptionalBigInt(dto.collectionId),
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async delete(id: bigint, ownerId: bigint, orgIds: bigint[]): Promise<void> {
    await this.findEditable(id, ownerId, orgIds);
    await this.prisma.watchAlert.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  async restore(id: bigint, ownerId: bigint): Promise<WatchAlert> {
    const alert = await this.prisma.watchAlert.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!alert) {
      throw new NotFoundException(`Deleted watch alert ${id} not found`);
    }
    const restored = await this.prisma.watchAlert.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return restored;
  }
}
