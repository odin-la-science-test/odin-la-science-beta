import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, StorageLocation } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateStorageLocationDto } from './dto/create-storage-location.dto';
import { UpdateStorageLocationDto } from './dto/update-storage-location.dto';
import { resolveLocationAncestry } from './resolve-location-ancestry';

const TYPE_PREFIXES: Record<string, string> = {
  Salle: 'R',
  Congelateur: 'FRZ',
  Congélateur: 'FRZ',
  Refrigerateur: 'FRI',
  Réfrigérateur: 'FRI',
  Etagere: 'SHF',
  Étagère: 'SHF',
  Tiroir: 'DRW',
  Boite: 'BOX',
  Boîte: 'BOX',
};

/**
 * AgDR-LOCAL-0032: a `kind:'product'` module on the shared collection lifecycle.
 * Extends {@link BaseCollectionService} for org-scoped bulk soft-delete / restore
 * (canonical `DELETE /batch` + `POST /batch/restore`, shared `BatchIdsDto`) and
 * the entity-grained audit trail (AgDR-0136). Per-item create/update/delete/restore
 * stay here (the hierarchy guard is storage-location-specific) and call
 * `recordActivity` to contribute `storage-location.<verb>` rows.
 */
@Injectable()
export class StorageLocationService extends BaseCollectionService {
  protected readonly entityType = 'storage-location';
  protected get delegate(): CollectionDelegate {
    return this.prisma.storageLocation;
  }

  constructor(
    private readonly prisma: PrismaService,
    audit: AuditService,
  ) {
    super(audit);
  }

  async findAllByOwner(organizationId: bigint): Promise<StorageLocation[]> {
    return this.prisma.storageLocation.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    organizationId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: StorageLocation[]; totalElements: number }> {
    const where: Prisma.StorageLocationWhereInput = { organizationId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.storageLocation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.storageLocation.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint): Promise<StorageLocation> {
    const location = await this.prisma.storageLocation.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!location) {
      throw new NotFoundException(`Storage location ${id} not found`);
    }
    return location;
  }

  async create(
    dto: CreateStorageLocationDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<StorageLocation> {
    if (dto.parentLocationId) {
      await this.findById(BigInt(dto.parentLocationId), organizationId);
    }
    const code = await this.generateCode(dto.type, organizationId);
    const created = await this.prisma.storageLocation.create({
      data: {
        name: dto.name,
        code,
        type: dto.type,
        parentLocationId: dto.parentLocationId ? BigInt(dto.parentLocationId) : null,
        temperature: dto.temperature ?? null,
        description: dto.description ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateStorageLocationDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<StorageLocation> {
    await this.findById(id, organizationId);
    let parentLocationId: bigint | null | undefined;
    if (dto.parentLocationId !== undefined) {
      parentLocationId = dto.parentLocationId ? BigInt(dto.parentLocationId) : null;
      if (parentLocationId !== null) {
        if (parentLocationId === id) {
          throw new BadRequestException('A storage location cannot be its own parent');
        }
        // Mirror create(): the parent must belong to the owning org.
        await this.findById(parentLocationId, organizationId);
      }
    }
    const updated = await this.prisma.storageLocation.update({
      where: { id },
      data: {
        name: dto.name,
        type: dto.type,
        parentLocationId,
        temperature: dto.temperature,
        description: dto.description,
      },
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findById(id, organizationId);
    // Only LIVE children block deletion — a soft-deleted child no longer counts.
    const childrenCount = await this.prisma.storageLocation.count({
      where: { parentLocationId: id, deletedAt: null },
    });
    if (childrenCount > 0) {
      throw new BadRequestException(`Cannot delete: ${childrenCount} child location(s)`);
    }
    await this.prisma.storageLocation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<StorageLocation> {
    const location = await this.prisma.storageLocation.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!location) {
      throw new NotFoundException(`Deleted storage location ${id} not found`);
    }
    const restored = await this.prisma.storageLocation.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  async search(organizationId: bigint, query: string): Promise<StorageLocation[]> {
    const where: Prisma.StorageLocationWhereInput = {
      organizationId,
      deletedAt: null,
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { code: { contains: query, mode: 'insensitive' } },
        { type: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ],
    };
    return this.prisma.storageLocation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async computeFullPath(
    location: Pick<StorageLocation, 'id' | 'name' | 'parentLocationId'>,
    organizationId: bigint,
  ): Promise<string> {
    // Canonical breadcrumb walk (name-only projection) — shared with the equipment
    // and inventory resolvers via resolveLocationAncestry (resolves self from id).
    const chain = await resolveLocationAncestry(this.prisma, location.id, organizationId);
    return chain.map((c) => c.name).join(' > ');
  }

  private async generateCode(type: string, organizationId: bigint): Promise<string> {
    const prefix = TYPE_PREFIXES[type] ?? type.substring(0, 3).toUpperCase();
    // Derive from the HIGHEST existing suffix for this org+prefix, not a row
    // COUNT: a COUNT collides after a delete (count drops but the high code
    // survives) and, before the per-org unique, across orgs (every org's
    // first row computed the same code, which the global unique rejected).
    // Scans soft-deleted rows too: a deleted code must never be reused (the
    // `(organizationId, code)` unique spans soft-deleted rows, so a restore
    // would otherwise collide). soft-delete-no-leak:allow — code-uniqueness scan
    // must see soft-deleted rows to prevent code reuse on restore.
    const existing = await this.prisma.storageLocation.findMany({
      where: { organizationId, code: { startsWith: `${prefix}-` } },
      select: { code: true },
    });
    let max = 0;
    for (const { code } of existing) {
      const n = Number(code.slice(prefix.length + 1));
      if (Number.isInteger(n) && n > max) max = n;
    }
    return `${prefix}-${max + 1}`;
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.storageLocation.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const header = 'id,name,code,type,parentLocationId,temperature,description,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.name),
        escapeCsvCell(e.code),
        escapeCsvCell(e.type),
        e.parentLocationId ? e.parentLocationId.toString() : '',
        e.temperature === null ? '' : e.temperature.toString(),
        escapeCsvCell(e.description ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
