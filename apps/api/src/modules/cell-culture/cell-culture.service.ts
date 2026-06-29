import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CellCulture, MediumChange, Prisma } from '@prisma/client';
import { CultureStatus } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { coerceEnum } from '../../common/coerce-enum';
import { resolveOptionalBigInt } from '../../common/coerce-optional';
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
import { CreateCellCultureDto } from './dto/create-cell-culture.dto';
import { CreateCryoSampleDto } from './dto/create-cryo-sample.dto';
import { CreateMediumChangeDto } from './dto/create-medium-change.dto';
import { CreatePassageDto } from './dto/create-passage.dto';
import { UpdateCellCultureDto } from './dto/update-cell-culture.dto';
import { UpdateCryoSampleDto } from './dto/update-cryo-sample.dto';
import { UpdateMediumChangeDto } from './dto/update-medium-change.dto';
import { UpdatePassageDto } from './dto/update-passage.dto';

// Culture reads carry passage/cryo counts; passages and cryo samples carry the
// parent culture name. CryoSample holds only a storageLocationId (no relation),
// so the location name is resolved by a batched lookup and attached here.
const cultureCountInclude = {
  _count: { select: { passages: true, cryoSamples: true } },
} satisfies Prisma.CellCultureInclude;

const passageCultureInclude = {
  culture: { select: { name: true } },
} satisfies Prisma.PassageInclude;

const cryoCultureInclude = {
  culture: { select: { name: true } },
} satisfies Prisma.CryoSampleInclude;

export type CellCultureWithCount = Prisma.CellCultureGetPayload<{
  include: typeof cultureCountInclude;
}>;

export type PassageWithCulture = Prisma.PassageGetPayload<{
  include: typeof passageCultureInclude;
}>;

type CryoWithCulture = Prisma.CryoSampleGetPayload<{
  include: typeof cryoCultureInclude;
}>;

export type CryoSampleEnriched = CryoWithCulture & {
  storageLocationName: string | null;
};

/** Access level required on the parent culture for a nested read/write (AgDR-LOCAL-0023). */
type CultureAccess = 'view' | 'edit';

@Injectable()
export class CellCultureService extends BaseCollectionService {
  protected readonly entityType = 'cell-culture';
  protected get delegate(): CollectionDelegate {
    return this.prisma.cellCulture;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'cell-culture';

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
  ): Promise<CellCulture> {
    const culture = await this.prisma.cellCulture.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (culture) return culture;
    const shared = await this.prisma.cellCulture.findFirst({
      where: { id, deletedAt: null },
    });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Cell culture ${id} not found`);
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

  private async enrichCryoSamples(
    samples: CryoWithCulture[],
    organizationId: bigint,
  ): Promise<CryoSampleEnriched[]> {
    const locationIds = [
      ...new Set(samples.map((s) => s.storageLocationId).filter((id): id is bigint => id !== null)),
    ];
    if (locationIds.length === 0) {
      return samples.map((s) => ({ ...s, storageLocationName: null }));
    }
    const locations = await this.prisma.storageLocation.findMany({
      where: { id: { in: locationIds }, organizationId },
      select: { id: true, name: true },
    });
    const nameById = new Map(locations.map((l) => [l.id.toString(), l.name]));
    return samples.map((s) => ({
      ...s,
      storageLocationName: s.storageLocationId
        ? (nameById.get(s.storageLocationId.toString()) ?? null)
        : null,
    }));
  }

  private async enrichCryoSample(
    sample: CryoWithCulture,
    organizationId: bigint,
  ): Promise<CryoSampleEnriched> {
    const [enriched] = await this.enrichCryoSamples([sample], organizationId);
    return enriched!;
  }

  // ──────────────── CellCulture ────────────────

  async findAll(organizationId: bigint, userId: bigint): Promise<CellCultureWithCount[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.cellCulture.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
      include: cultureCountInclude,
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: CellCultureWithCount[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.CellCultureWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.cellCulture.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: cultureCountInclude,
      }),
      this.prisma.cellCulture.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(
    id: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CellCultureWithCount> {
    const culture = await this.prisma.cellCulture.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: cultureCountInclude,
    });
    if (culture) return culture;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.cellCulture.findFirst({
      where: { id, deletedAt: null },
      include: cultureCountInclude,
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Cell culture ${id} not found`);
  }

  async search(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<CellCultureWithCount[]> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    return this.prisma.cellCulture.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: cultureCountInclude,
    });
  }

  async searchPaged(
    organizationId: bigint,
    userId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: CellCultureWithCount[]; totalElements: number }> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.cellCulture.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: cultureCountInclude,
      }),
      this.prisma.cellCulture.count({ where }),
    ]);
    return { content, totalElements };
  }

  private async buildSearchWhere(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Prisma.CellCultureWhereInput> {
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
            { name: { contains: query, mode: 'insensitive' } },
            { species: { contains: query, mode: 'insensitive' } },
            { strain: { contains: query, mode: 'insensitive' } },
            { notes: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async create(
    dto: CreateCellCultureDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CellCultureWithCount> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const created = await this.prisma.cellCulture.create({
      data: {
        name: dto.name,
        species: dto.species ?? null,
        strain: dto.strain ?? null,
        status: coerceEnum(CultureStatus, dto.status) ?? 'ACTIVE',
        passageNumber: dto.passageNumber ?? 0,
        origin: dto.origin ?? null,
        notes: dto.notes ?? null,
        confluencePercent: dto.confluencePercent ?? null,
        nextPassageDate: dto.nextPassageDate ? new Date(dto.nextPassageDate) : null,
        flaskCount: dto.flaskCount ?? null,
        incubatorId: dto.incubatorId ? BigInt(dto.incubatorId) : null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
      include: cultureCountInclude,
    });
    await this.recordActivity('create', userId, String(created.id));
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateCellCultureDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CellCultureWithCount> {
    await this.findEditable(id, organizationId, userId);
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    }

    const updated = await this.prisma.cellCulture.update({
      where: { id },
      data: {
        name: dto.name,
        species: dto.species,
        strain: dto.strain,
        status: coerceEnum(CultureStatus, dto.status),
        passageNumber: dto.passageNumber,
        origin: dto.origin,
        notes: dto.notes,
        confluencePercent: dto.confluencePercent,
        nextPassageDate: dto.nextPassageDate ? new Date(dto.nextPassageDate) : undefined,
        flaskCount: dto.flaskCount,
        incubatorId: resolveOptionalBigInt(dto.incubatorId),
        collectionId: resolveOptionalBigInt(dto.collectionId),
      },
      include: cultureCountInclude,
    });
    await this.recordActivity('update', userId, String(id));
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.cellCulture.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id));
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<CellCultureWithCount> {
    const culture = await this.prisma.cellCulture.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!culture) {
      throw new NotFoundException(`Deleted cell culture ${id} not found`);
    }
    const restored = await this.prisma.cellCulture.update({
      where: { id },
      data: { deletedAt: null },
      include: cultureCountInclude,
    });
    await this.recordActivity('restore', userId, String(id));
    return restored;
  }

  // ──────────────── Ownership verification ────────────────

  /**
   * Parent gate for the nested passages / cryo samples / medium changes: org
   * lookup with the collection-inheritance fallback (AgDR-LOCAL-0023) — children
   * inherit access through the culture record, so a collection VIEWER may read
   * them and a collection EDITOR may mutate them.
   */
  async verifyCultureOwnership(
    cultureId: bigint,
    organizationId: bigint,
    userId: bigint,
    access: CultureAccess,
  ): Promise<CellCulture> {
    const culture = await this.prisma.cellCulture.findFirst({
      where: { id: cultureId, organizationId, deletedAt: null },
    });
    if (culture) return culture;
    const shared = await this.prisma.cellCulture.findFirst({
      where: { id: cultureId, deletedAt: null },
    });
    if (shared) {
      const allowed =
        access === 'edit'
          ? await this.collectionAccess.canEditCollection(shared.collectionId, userId, [
              organizationId,
            ])
          : await this.collectionAccess.canViewCollection(shared.collectionId, userId, [
              organizationId,
            ]);
      if (allowed) return shared;
    }
    throw new ForbiddenException(`Access to culture ${cultureId} denied`);
  }

  // ──────────────── CryoSample ────────────────

  async findAllCryoSamples(
    cultureId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CryoSampleEnriched[]> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, 'view');
    const samples = await this.prisma.cryoSample.findMany({
      where: { cultureId },
      orderBy: { frozenAt: 'desc' },
      include: cryoCultureInclude,
    });
    return this.enrichCryoSamples(samples, organizationId);
  }

  async searchCryoSamples(
    cultureId: bigint,
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<CryoSampleEnriched[]> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, 'view');
    const samples = await this.prisma.cryoSample.findMany({
      where: {
        cultureId,
        OR: [
          { frozenBy: { contains: query, mode: 'insensitive' } },
          { notes: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { frozenAt: 'desc' },
      include: cryoCultureInclude,
    });
    return this.enrichCryoSamples(samples, organizationId);
  }

  async findCryoSampleById(
    cultureId: bigint,
    sampleId: bigint,
    organizationId: bigint,
    userId: bigint,
    access: CultureAccess = 'view',
  ): Promise<CryoSampleEnriched> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, access);
    const sample = await this.prisma.cryoSample.findFirst({
      where: { id: sampleId, cultureId },
      include: cryoCultureInclude,
    });
    if (!sample) {
      throw new NotFoundException(`Cryo sample ${sampleId} not found in culture ${cultureId}`);
    }
    return this.enrichCryoSample(sample, organizationId);
  }

  async createCryoSample(
    cultureId: bigint,
    dto: CreateCryoSampleDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CryoSampleEnriched> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, 'edit');
    if (dto.storageLocationId != null) {
      // Exclude soft-deleted locations (#243): a cryo sample must not be filed
      // into a deleted location.
      const loc = await this.prisma.storageLocation.findFirst({
        where: { id: BigInt(dto.storageLocationId), organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!loc) throw new BadRequestException('Invalid storage location');
    }
    const sample = await this.prisma.cryoSample.create({
      data: {
        cultureId,
        storageLocationId: dto.storageLocationId ? BigInt(dto.storageLocationId) : null,
        frozenAt: new Date(dto.frozenAt),
        frozenBy: dto.frozenBy ?? null,
        cellCount: dto.cellCount ? BigInt(dto.cellCount) : null,
        viability: dto.viability ?? null,
        notes: dto.notes ?? null,
        organizationId,
        createdById: userId,
      },
      include: cryoCultureInclude,
    });
    await this.recordActivity('cryo.create', userId, String(sample.id));
    return this.enrichCryoSample(sample, organizationId);
  }

  async updateCryoSample(
    cultureId: bigint,
    sampleId: bigint,
    dto: UpdateCryoSampleDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<CryoSampleEnriched> {
    await this.findCryoSampleById(cultureId, sampleId, organizationId, userId, 'edit');

    if (dto.storageLocationId != null) {
      // Exclude soft-deleted locations (#243): a cryo sample must not be filed
      // into a deleted location.
      const loc = await this.prisma.storageLocation.findFirst({
        where: { id: BigInt(dto.storageLocationId), organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!loc) throw new BadRequestException('Invalid storage location');
    }

    const sample = await this.prisma.cryoSample.update({
      where: { id: sampleId },
      data: {
        storageLocationId: resolveOptionalBigInt(dto.storageLocationId),
        frozenAt: dto.frozenAt ? new Date(dto.frozenAt) : undefined,
        frozenBy: dto.frozenBy,
        cellCount: resolveOptionalBigInt(dto.cellCount),
        viability: dto.viability,
        notes: dto.notes,
      },
      include: cryoCultureInclude,
    });
    await this.recordActivity('cryo.update', userId, String(sampleId));
    return this.enrichCryoSample(sample, organizationId);
  }

  async deleteCryoSample(
    cultureId: bigint,
    sampleId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findCryoSampleById(cultureId, sampleId, organizationId, userId, 'edit');
    await this.prisma.cryoSample.delete({ where: { id: sampleId } });
    await this.recordActivity('cryo.delete', userId, String(sampleId));
  }

  // ──────────────── Passage ────────────────

  async findAllPassages(
    cultureId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PassageWithCulture[]> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, 'view');
    return this.prisma.passage.findMany({
      where: { cultureId },
      orderBy: { passageNumber: 'desc' },
      include: passageCultureInclude,
    });
  }

  async searchPassages(
    cultureId: bigint,
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<PassageWithCulture[]> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, 'view');
    return this.prisma.passage.findMany({
      where: {
        cultureId,
        OR: [
          { performedBy: { contains: query, mode: 'insensitive' } },
          { notes: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { passageNumber: 'desc' },
      include: passageCultureInclude,
    });
  }

  async findPassageById(
    cultureId: bigint,
    passageId: bigint,
    organizationId: bigint,
    userId: bigint,
    access: CultureAccess = 'view',
  ): Promise<PassageWithCulture> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, access);
    const passage = await this.prisma.passage.findFirst({
      where: { id: passageId, cultureId },
      include: passageCultureInclude,
    });
    if (!passage) {
      throw new NotFoundException(`Passage ${passageId} not found in culture ${cultureId}`);
    }
    return passage;
  }

  async createPassage(
    cultureId: bigint,
    dto: CreatePassageDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PassageWithCulture> {
    const culture = await this.verifyCultureOwnership(cultureId, organizationId, userId, 'edit');

    // The client may pin a passage number; otherwise take the culture's next.
    const passageNumber = dto.passageNumber ?? culture.passageNumber + 1;

    const result = await this.prisma.$transaction(async (tx) => {
      const created = await tx.passage.create({
        data: {
          cultureId,
          passageNumber,
          date: new Date(dto.date),
          mediumItemId: dto.mediumItemId ? BigInt(dto.mediumItemId) : null,
          splitRatio: dto.splitRatio ?? null,
          notes: dto.notes ?? null,
          performedBy: dto.performedBy ?? null,
          organizationId,
          createdById: userId,
        },
        include: passageCultureInclude,
      });

      // Keep the culture's current passage number in sync with the new passage.
      await tx.cellCulture.update({
        where: { id: cultureId },
        data: { passageNumber },
      });

      return created;
    });
    await this.recordActivity('passage.create', userId, String(result.id));
    return result;
  }

  async updatePassage(
    cultureId: bigint,
    passageId: bigint,
    dto: UpdatePassageDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PassageWithCulture> {
    await this.findPassageById(cultureId, passageId, organizationId, userId, 'edit');

    const updated = await this.prisma.passage.update({
      where: { id: passageId },
      data: {
        passageNumber: dto.passageNumber,
        date: dto.date ? new Date(dto.date) : undefined,
        mediumItemId: resolveOptionalBigInt(dto.mediumItemId),
        splitRatio: dto.splitRatio,
        notes: dto.notes,
        performedBy: dto.performedBy,
      },
      include: passageCultureInclude,
    });
    await this.recordActivity('passage.update', userId, String(passageId));
    return updated;
  }

  async deletePassage(
    cultureId: bigint,
    passageId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findPassageById(cultureId, passageId, organizationId, userId, 'edit');
    await this.prisma.passage.delete({ where: { id: passageId } });
    await this.recordActivity('passage.delete', userId, String(passageId));
  }

  // ──────────────── MediumChange ────────────────

  async findAllMediumChanges(
    cultureId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<MediumChange[]> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, 'view');
    return this.prisma.mediumChange.findMany({
      where: { cultureId },
      orderBy: { changedAt: 'desc' },
    });
  }

  async findMediumChangeById(
    cultureId: bigint,
    changeId: bigint,
    organizationId: bigint,
    userId: bigint,
    access: CultureAccess = 'view',
  ): Promise<MediumChange> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, access);
    const change = await this.prisma.mediumChange.findFirst({
      where: { id: changeId, cultureId },
    });
    if (!change) {
      throw new NotFoundException(`Medium change ${changeId} not found in culture ${cultureId}`);
    }
    return change;
  }

  async createMediumChange(
    cultureId: bigint,
    dto: CreateMediumChangeDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<MediumChange> {
    await this.verifyCultureOwnership(cultureId, organizationId, userId, 'edit');
    const created = await this.prisma.mediumChange.create({
      data: {
        cultureId,
        changedAt: new Date(dto.changedAt),
        mediumType: dto.mediumType ?? null,
        volume: dto.volume ?? null,
        performedBy: dto.performedBy ?? null,
        notes: dto.notes ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('medium-change.create', userId, String(created.id));
    return created;
  }

  async updateMediumChange(
    cultureId: bigint,
    changeId: bigint,
    dto: UpdateMediumChangeDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<MediumChange> {
    await this.findMediumChangeById(cultureId, changeId, organizationId, userId, 'edit');
    const updated = await this.prisma.mediumChange.update({
      where: { id: changeId },
      data: {
        changedAt: dto.changedAt ? new Date(dto.changedAt) : undefined,
        mediumType: dto.mediumType,
        volume: dto.volume,
        performedBy: dto.performedBy,
        notes: dto.notes,
      },
    });
    await this.recordActivity('medium-change.update', userId, String(changeId));
    return updated;
  }

  async deleteMediumChange(
    cultureId: bigint,
    changeId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findMediumChangeById(cultureId, changeId, organizationId, userId, 'edit');
    await this.prisma.mediumChange.delete({ where: { id: changeId } });
    await this.recordActivity('medium-change.delete', userId, String(changeId));
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const cultures = await this.prisma.cellCulture.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const header =
      'id,name,species,strain,status,passageNumber,confluencePercent,nextPassageDate,createdAt';
    const rows = cultures.map((c) =>
      [
        c.id.toString(),
        escapeCsvCell(c.name),
        escapeCsvCell(c.species ?? ''),
        escapeCsvCell(c.strain ?? ''),
        c.status,
        c.passageNumber.toString(),
        c.confluencePercent?.toString() ?? '',
        c.nextPassageDate?.toISOString() ?? '',
        c.createdAt.toISOString(),
      ].join(','),
    );
    return [header, ...rows].join('\n');
  }
}
