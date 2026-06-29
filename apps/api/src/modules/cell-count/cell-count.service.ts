import { Injectable, NotFoundException } from '@nestjs/common';
import type { CellCount, Prisma } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCellCountDto } from './dto/create-cell-count.dto';
import { UpdateCellCountDto } from './dto/update-cell-count.dto';

@Injectable()
export class CellCountService extends BaseCollectionService {
  // Canonical morph-map entity slug (LOCAL-0008 / AgDR-0231) — the audit projection key.
  protected readonly entityType = 'cell-count';
  protected get delegate(): CollectionDelegate {
    return this.prisma.cellCount;
  }

  constructor(
    private readonly prisma: PrismaService,
    audit: AuditService,
  ) {
    super(audit);
  }

  async findAllByOwner(organizationId: bigint): Promise<CellCount[]> {
    return this.prisma.cellCount.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { date: 'desc' },
    });
  }

  async findPagedByOwner(
    organizationId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: CellCount[]; totalElements: number }> {
    const where: Prisma.CellCountWhereInput = {
      organizationId,
      deletedAt: null,
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.cellCount.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.cellCount.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint): Promise<CellCount> {
    const entry = await this.prisma.cellCount.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`CellCount ${id} not found`);
    }
    return entry;
  }

  async create(
    dto: CreateCellCountDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CellCount> {
    const concentration = this.calculateConcentration(dto.totalWbc, dto.volume, dto.dilutionFactor);
    const created = await this.prisma.cellCount.create({
      data: {
        date: new Date(dto.date),
        sampleId: dto.sampleId ?? null,
        totalWbc: dto.totalWbc ?? null,
        neutrophils: dto.neutrophils ?? null,
        eosinophils: dto.eosinophils ?? null,
        basophils: dto.basophils ?? null,
        monocytes: dto.monocytes ?? null,
        lymphocytes: dto.lymphocytes ?? null,
        erythrocytes: dto.erythrocytes == null ? null : BigInt(dto.erythrocytes),
        platelets: dto.platelets == null ? null : BigInt(dto.platelets),
        concentration,
        volume: dto.volume ?? null,
        dilutionFactor: dto.dilutionFactor ?? null,
        erythrocyteAnomalies: dto.erythrocyteAnomalies ?? null,
        leukocyteAnomalies: dto.leukocyteAnomalies ?? null,
        bacteria: dto.bacteria == null ? null : BigInt(dto.bacteria),
        chamberType: dto.chamberType ?? null,
        notes: dto.notes ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('create', userId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateCellCountDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CellCount> {
    const existing = await this.findById(id, organizationId);

    const totalWbc = dto.totalWbc ?? existing.totalWbc;
    const volume = dto.volume ?? existing.volume;
    const dilutionFactor = dto.dilutionFactor ?? existing.dilutionFactor;
    const concentration = this.calculateConcentration(
      totalWbc ?? undefined,
      volume ?? undefined,
      dilutionFactor ?? undefined,
    );

    const updated = await this.prisma.cellCount.update({
      where: { id },
      data: {
        date: dto.date == null ? undefined : new Date(dto.date),
        sampleId: dto.sampleId,
        totalWbc: dto.totalWbc,
        neutrophils: dto.neutrophils,
        eosinophils: dto.eosinophils,
        basophils: dto.basophils,
        monocytes: dto.monocytes,
        lymphocytes: dto.lymphocytes,
        erythrocytes: dto.erythrocytes == null ? undefined : BigInt(dto.erythrocytes),
        platelets: dto.platelets == null ? undefined : BigInt(dto.platelets),
        concentration,
        volume: dto.volume,
        dilutionFactor: dto.dilutionFactor,
        erythrocyteAnomalies: dto.erythrocyteAnomalies,
        leukocyteAnomalies: dto.leukocyteAnomalies,
        bacteria: dto.bacteria == null ? undefined : BigInt(dto.bacteria),
        chamberType: dto.chamberType,
        notes: dto.notes,
      },
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findById(id, organizationId);
    await this.prisma.cellCount.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  // batchDelete / batchRestore inherited from BaseCollectionService (owner-scoped,
  // emits the entity-grained audit row — AgDR-LOCAL-0032 §3 / AgDR-0231).

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<CellCount> {
    const entry = await this.prisma.cellCount.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`CellCount ${id} not found`);
    }
    const restored = await this.prisma.cellCount.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  async search(organizationId: bigint, query: string): Promise<CellCount[]> {
    const where = this.buildSearchWhere(organizationId, query);
    return this.prisma.cellCount.findMany({
      where,
      orderBy: { date: 'desc' },
    });
  }

  async searchPaged(
    organizationId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: CellCount[]; totalElements: number }> {
    const where = this.buildSearchWhere(organizationId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.cellCount.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.cellCount.count({ where }),
    ]);
    return { content, totalElements };
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.cellCount.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { date: 'desc' },
    });

    const header =
      'id,date,sampleId,totalWbc,neutrophils,eosinophils,basophils,monocytes,lymphocytes,erythrocytes,platelets,concentration,volume,dilutionFactor,erythrocyteAnomalies,leukocyteAnomalies,notes,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        e.date.toISOString(),
        escapeCsvCell(e.sampleId ?? ''),
        e.totalWbc?.toString() ?? '',
        e.neutrophils?.toString() ?? '',
        e.eosinophils?.toString() ?? '',
        e.basophils?.toString() ?? '',
        e.monocytes?.toString() ?? '',
        e.lymphocytes?.toString() ?? '',
        e.erythrocytes?.toString() ?? '',
        e.platelets?.toString() ?? '',
        e.concentration?.toString() ?? '',
        e.volume?.toString() ?? '',
        e.dilutionFactor?.toString() ?? '',
        escapeCsvCell(e.erythrocyteAnomalies ?? ''),
        escapeCsvCell(e.leukocyteAnomalies ?? ''),
        escapeCsvCell(e.notes ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }

  private calculateConcentration(
    totalWbc?: number,
    volume?: number,
    dilutionFactor?: number,
  ): number | null {
    if (totalWbc != null && volume != null && volume > 0 && dilutionFactor != null) {
      return (totalWbc / volume) * dilutionFactor;
    }
    return null;
  }

  private buildSearchWhere(organizationId: bigint, query: string): Prisma.CellCountWhereInput {
    return {
      organizationId,
      deletedAt: null,
      OR: [
        { sampleId: { contains: query, mode: 'insensitive' } },
        { erythrocyteAnomalies: { contains: query, mode: 'insensitive' } },
        { leukocyteAnomalies: { contains: query, mode: 'insensitive' } },
        { notes: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
