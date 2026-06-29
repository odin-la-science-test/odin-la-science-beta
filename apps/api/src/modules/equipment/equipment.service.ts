import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Equipment, Prisma } from '@prisma/client';
import { EquipmentStatus } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { coerceEnum } from '../../common/coerce-enum';
import { resolveOptionalBigInt, resolveOptionalDate } from '../../common/coerce-optional';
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
import { resolveLocationAncestry } from '../storage-location/resolve-location-ancestry';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';

@Injectable()
export class EquipmentService extends BaseCollectionService {
  protected readonly entityType = 'equipment';
  protected get delegate(): CollectionDelegate {
    return this.prisma.equipment;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'equipment';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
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
  ): Promise<Equipment> {
    const equipment = await this.prisma.equipment.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (equipment) return equipment;
    const shared = await this.prisma.equipment.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Equipment ${id} not found`);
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

  async findAll(organizationId: bigint, userId: bigint): Promise<Equipment[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.equipment.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: Equipment[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.EquipmentWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.equipment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.equipment.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<Equipment> {
    const equipment = await this.prisma.equipment.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (equipment) return equipment;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.equipment.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Equipment ${id} not found`);
  }

  async create(
    dto: CreateEquipmentDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Equipment> {
    await this.assertLocationOwned(dto.locationId, organizationId);
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const equipment = await this.prisma.equipment.create({
      data: {
        name: dto.name,
        type: dto.type ?? null,
        brand: dto.brand ?? null,
        model: dto.model ?? null,
        serialNumber: dto.serialNumber ?? null,
        status: coerceEnum(EquipmentStatus, dto.status) ?? 'OPERATIONAL',
        nextMaintenanceDate: dto.nextMaintenanceDate ? new Date(dto.nextMaintenanceDate) : null,
        locationId: dto.locationId ? BigInt(dto.locationId) : null,
        notes: dto.notes ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(equipment.id));
    return equipment;
  }

  async update(
    id: bigint,
    dto: UpdateEquipmentDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<Equipment> {
    await this.findEditable(id, organizationId, userId);
    await this.assertLocationOwned(dto.locationId, organizationId);
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    }

    const updated = await this.prisma.equipment.update({
      where: { id },
      data: {
        name: dto.name,
        type: dto.type,
        brand: dto.brand,
        model: dto.model,
        serialNumber: dto.serialNumber,
        status: dto.status,
        nextMaintenanceDate: resolveOptionalDate(dto.nextMaintenanceDate),
        locationId: resolveOptionalBigInt(dto.locationId),
        notes: dto.notes,
        collectionId: resolveOptionalBigInt(dto.collectionId),
      },
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.equipment.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<Equipment> {
    const equipment = await this.prisma.equipment.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!equipment) {
      throw new NotFoundException(`Deleted equipment ${id} not found`);
    }
    const restored = await this.prisma.equipment.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  async search(organizationId: bigint, userId: bigint, query: string): Promise<Equipment[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.equipment.findMany({
      where: {
        deletedAt: null,
        // AND-composed so the access-scope OR and the text-search OR never merge.
        AND: [
          orgOrCollectionScope(organizationId, viewable),
          {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { type: { contains: query, mode: 'insensitive' } },
              { brand: { contains: query, mode: 'insensitive' } },
              { model: { contains: query, mode: 'insensitive' } },
              { serialNumber: { contains: query, mode: 'insensitive' } },
              { notes: { contains: query, mode: 'insensitive' } },
            ],
          },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async assertLocationOwned(
    locationId: number | null | undefined,
    organizationId: bigint,
  ): Promise<void> {
    if (locationId == null) return;
    // Exclude soft-deleted locations (#243): equipment must not be filed into a
    // deleted location.
    const ref = await this.prisma.storageLocation.findFirst({
      where: { id: BigInt(locationId), organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!ref) throw new BadRequestException('Invalid storage location');
  }

  async computeLocationFullPath(
    locationId: bigint | null,
    organizationId: bigint,
  ): Promise<{ fullPath: string | null; fullPathNames: string | null }> {
    if (!locationId) return { fullPath: null, fullPathNames: null };
    const chain = await resolveLocationAncestry(this.prisma, locationId, organizationId);
    if (chain.length === 0) return { fullPath: null, fullPathNames: null };
    return {
      fullPath: chain.map((c) => c.code).join(' > '),
      fullPathNames: chain.map((c) => c.name).join(' > '),
    };
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const items = await this.prisma.equipment.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const header = 'id,name,type,brand,model,serialNumber,status,nextMaintenanceDate,createdAt';
    const rows = items.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.name),
        escapeCsvCell(e.type ?? ''),
        escapeCsvCell(e.brand ?? ''),
        escapeCsvCell(e.model ?? ''),
        escapeCsvCell(e.serialNumber ?? ''),
        e.status,
        e.nextMaintenanceDate?.toISOString() ?? '',
        e.createdAt.toISOString(),
      ].join(','),
    );
    return [header, ...rows].join('\n');
  }
}
