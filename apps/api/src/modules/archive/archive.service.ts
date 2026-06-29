import { Injectable, NotFoundException } from '@nestjs/common';
import type { ArchiveEntry, Prisma } from '@prisma/client';

import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateArchiveEntryDto } from './dto/create-archive.dto';
import { UpdateArchiveEntryDto } from './dto/update-archive.dto';

@Injectable()
export class ArchiveService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByOwner(ownerId: bigint): Promise<ArchiveEntry[]> {
    return this.prisma.archiveEntry.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { archivedAt: 'desc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: ArchiveEntry[]; totalElements: number }> {
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.archiveEntry.findMany({
        where: { ownerId, deletedAt: null },
        orderBy: { archivedAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.archiveEntry.count({ where: { ownerId, deletedAt: null } }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint): Promise<ArchiveEntry> {
    const entry = await this.prisma.archiveEntry.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Archive entry ${id} not found`);
    }
    return entry;
  }

  async create(dto: CreateArchiveEntryDto, ownerId: bigint): Promise<ArchiveEntry> {
    return this.prisma.archiveEntry.create({
      data: {
        sourceModule: dto.sourceModule,
        entityId: BigInt(dto.entityId),
        entityType: dto.entityType,
        entitySnapshot: dto.entitySnapshot,
        tags: dto.tags ?? null,
        notes: dto.notes ?? null,
        ownerId,
      },
    });
  }

  async update(id: bigint, dto: UpdateArchiveEntryDto, ownerId: bigint): Promise<ArchiveEntry> {
    await this.findById(id, ownerId);
    return this.prisma.archiveEntry.update({
      where: { id },
      data: {
        tags: dto.tags,
        notes: dto.notes,
      },
    });
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    // Soft-delete (set the tombstone) so the action is undoable (AgDR-0197) and the
    // audit trail is preserved (AgDR-0225 / LOCAL-0032 §4.2: archive is the
    // recoverable trash). Reads already filter `deletedAt: null`.
    await this.prisma.archiveEntry.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async batchDelete(ids: bigint[], ownerId: bigint): Promise<number> {
    const result = await this.prisma.archiveEntry.updateMany({
      where: {
        id: { in: ids },
        ownerId,
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    });
    return result.count;
  }

  /** Undo a soft-delete: clear the tombstone (AgDR-0197 restore). */
  async restore(id: bigint, ownerId: bigint): Promise<ArchiveEntry> {
    const entry = await this.prisma.archiveEntry.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Archive entry ${id} not found`);
    }
    return this.prisma.archiveEntry.update({ where: { id }, data: { deletedAt: null } });
  }

  async search(ownerId: bigint, query: string): Promise<ArchiveEntry[]> {
    const where = this.buildSearchWhere(ownerId, query);
    return this.prisma.archiveEntry.findMany({
      where,
      orderBy: { archivedAt: 'desc' },
    });
  }

  async searchPaged(
    ownerId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: ArchiveEntry[]; totalElements: number }> {
    const where = this.buildSearchWhere(ownerId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.archiveEntry.findMany({
        where,
        orderBy: { archivedAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.archiveEntry.count({ where }),
    ]);
    return { content, totalElements };
  }

  async exportCsv(ownerId: bigint): Promise<string> {
    const entries = await this.prisma.archiveEntry.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { archivedAt: 'desc' },
    });

    const header =
      'id,sourceModule,entityId,entityType,entitySnapshot,tags,notes,archivedAt,createdAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.sourceModule),
        e.entityId.toString(),
        escapeCsvCell(e.entityType),
        escapeCsvCell(e.entitySnapshot),
        escapeCsvCell(e.tags ?? ''),
        escapeCsvCell(e.notes ?? ''),
        e.archivedAt.toISOString(),
        e.createdAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }

  private buildSearchWhere(ownerId: bigint, query: string): Prisma.ArchiveEntryWhereInput {
    return {
      ownerId,
      deletedAt: null,
      OR: [
        { entityType: { contains: query, mode: 'insensitive' } },
        { sourceModule: { contains: query, mode: 'insensitive' } },
        { tags: { contains: query, mode: 'insensitive' } },
        { notes: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
