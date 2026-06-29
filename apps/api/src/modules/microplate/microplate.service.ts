import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { MicroPlate, PlateTemplate, Prisma } from '@prisma/client';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

import type { CurrentActorValue } from '../../auth/current-org.decorator';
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
import { ApplyContentDto } from './dto/apply-content.dto';
import { CreateMicroPlateDto } from './dto/create-micro-plate.dto';
import { CreatePlateTemplateDto, type TemplateCell } from './dto/create-plate-template.dto';
import { CreateWellDto } from './dto/create-well.dto';
import { CreateWellContentDto } from './dto/create-well-content.dto';
import { CreateWellResultDto } from './dto/create-well-result.dto';
import { UpdateMicroPlateDto } from './dto/update-micro-plate.dto';
import { UpdateWellDto } from './dto/update-well.dto';

// Plate reads carry the well count so the DTO can report `wellCount` (the
// frontend shows it on every plate card/detail).
const microPlateInclude = {
  _count: { select: { wells: true } },
} satisfies Prisma.MicroPlateInclude;

export type MicroPlateWithCount = Prisma.MicroPlateGetPayload<{
  include: typeof microPlateInclude;
}>;

// Wells are read with their contents (for the blended-colour grid) and results.
const wellInclude = {
  contents: { orderBy: { createdAt: 'asc' } },
  results: { orderBy: { recordedAt: 'asc' } },
} satisfies Prisma.WellInclude;

export type WellWithChildren = Prisma.WellGetPayload<{ include: typeof wellInclude }>;

export type PlateTemplateModel = PlateTemplate;

// Plate geometry by format (kept server-side for PDF rendering; mirrors the
// frontend PLATE_LAYOUTS in plate-viewer.tsx).
const PLATE_LAYOUTS: Record<string, { rows: string[]; cols: number[] }> = {
  '6': { rows: ['A', 'B'], cols: [1, 2, 3] },
  '12': { rows: ['A', 'B', 'C'], cols: [1, 2, 3, 4] },
  '24': { rows: ['A', 'B', 'C', 'D'], cols: [1, 2, 3, 4, 5, 6] },
  '48': { rows: ['A', 'B', 'C', 'D', 'E', 'F'], cols: [1, 2, 3, 4, 5, 6, 7, 8] },
  '96': {
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    cols: Array.from({ length: 12 }, (_, i) => i + 1),
  },
  '384': {
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'],
    cols: Array.from({ length: 24 }, (_, i) => i + 1),
  },
};

/**
 * Additive blend of N hex colours into one (user requirement: overlapping
 * elements' colours "fusionnent"). Averages the RGB channels; returns null when
 * no colour is set so the caller can fall back to a neutral fill.
 */
function mergeColors(colors: (string | null)[]): string | null {
  const valid = colors.filter((c): c is string => !!c && /^#[0-9a-fA-F]{6}/.test(c));
  if (valid.length === 0) return null;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const c of valid) {
    r += parseInt(c.slice(1, 3), 16);
    g += parseInt(c.slice(3, 5), 16);
    b += parseInt(c.slice(5, 7), 16);
  }
  const n = valid.length;
  const hex = (v: number): string =>
    Math.round(v / n)
      .toString(16)
      .padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** "name=value unit" for a result, flattened into a single cell/string. */
function formatResult(name: string, value: string, unit: string | null): string {
  const suffix = unit ? ` ${unit}` : '';
  return `${name}=${value}${suffix}`;
}

/** PDF disc cell size (px) per plate format. */
function pdfCellSize(format: string): number {
  if (format === '384') return 16;
  if (format === '96') return 28;
  return 40;
}

@Injectable()
export class MicroplateService extends BaseCollectionService {
  protected readonly entityType = 'microplate';
  protected get delegate(): CollectionDelegate {
    return this.prisma.microPlate;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'microplate';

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
  ): Promise<MicroPlate> {
    const plate = await this.prisma.microPlate.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (plate) return plate;
    const shared = await this.prisma.microPlate.findFirst({ where: { id, deletedAt: null } });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Microplate ${id} not found`);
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

  // ──────────────── MicroPlate ────────────────

  async findAll(organizationId: bigint, userId: bigint): Promise<MicroPlateWithCount[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.microPlate.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
      include: microPlateInclude,
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: MicroPlateWithCount[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.MicroPlateWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.microPlate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: microPlateInclude,
      }),
      this.prisma.microPlate.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<MicroPlateWithCount> {
    const plate = await this.prisma.microPlate.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: microPlateInclude,
    });
    if (plate) return plate;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.microPlate.findFirst({
      where: { id, deletedAt: null },
      include: microPlateInclude,
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Microplate ${id} not found`);
  }

  private async buildSearchWhere(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Prisma.MicroPlateWhereInput> {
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
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async search(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<MicroPlateWithCount[]> {
    return this.prisma.microPlate.findMany({
      where: await this.buildSearchWhere(organizationId, userId, query),
      orderBy: { createdAt: 'desc' },
      include: microPlateInclude,
    });
  }

  async searchPaged(
    organizationId: bigint,
    userId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: MicroPlateWithCount[]; totalElements: number }> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.microPlate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: microPlateInclude,
      }),
      this.prisma.microPlate.count({ where }),
    ]);
    return { content, totalElements };
  }

  async create(
    dto: CreateMicroPlateDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<MicroPlateWithCount> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const created = await this.prisma.microPlate.create({
      data: {
        name: dto.name,
        format: dto.format,
        description: dto.description ?? null,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
      include: microPlateInclude,
    });
    await this.recordActivity('create', userId, String(created.id), undefined, organizationId);
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateMicroPlateDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<MicroPlateWithCount> {
    await this.findEditable(id, organizationId, userId);
    let collectionId: bigint | null | undefined;
    if (dto.collectionId !== undefined) {
      await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
      collectionId = dto.collectionId ? BigInt(dto.collectionId) : null;
    }
    const updated = await this.prisma.microPlate.update({
      where: { id },
      data: {
        name: dto.name,
        format: dto.format,
        description: dto.description,
        collectionId,
      },
      include: microPlateInclude,
    });
    await this.recordActivity('update', userId, String(id), undefined, organizationId);
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.microPlate.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id), undefined, organizationId);
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<MicroPlateWithCount> {
    const plate = await this.prisma.microPlate.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!plate) {
      throw new NotFoundException(`Deleted microplate ${id} not found`);
    }
    const restored = await this.prisma.microPlate.update({
      where: { id },
      data: { deletedAt: null },
      include: microPlateInclude,
    });
    // Entity-grained audit trail (#179 / AgDR-LOCAL-0032). Mirrors the base
    // soft-delete/restore path: pass organizationId for the org-scoped
    // audit-review (#478 / AgDR-LOCAL-0040).
    await this.recordActivity('restore', userId, String(id), undefined, organizationId);
    return restored;
  }

  // ──────────────── Well ────────────────

  async verifyPlateOwnership(plateId: bigint, organizationId: bigint): Promise<MicroPlate> {
    const plate = await this.prisma.microPlate.findFirst({
      where: { id: plateId, organizationId, deletedAt: null },
    });
    if (!plate) {
      throw new ForbiddenException(`Access to microplate ${plateId} denied`);
    }
    return plate;
  }

  async findAllWells(plateId: bigint, organizationId: bigint): Promise<WellWithChildren[]> {
    await this.verifyPlateOwnership(plateId, organizationId);
    return this.prisma.well.findMany({
      where: { plateId },
      orderBy: [{ row: 'asc' }, { column: 'asc' }],
      include: wellInclude,
    });
  }

  async findWellById(
    plateId: bigint,
    wellId: bigint,
    organizationId: bigint,
  ): Promise<WellWithChildren> {
    await this.verifyPlateOwnership(plateId, organizationId);
    const well = await this.prisma.well.findFirst({
      where: { id: wellId, plateId },
      include: wellInclude,
    });
    if (!well) {
      throw new NotFoundException(`Well ${wellId} not found in microplate ${plateId}`);
    }
    return well;
  }

  async createWell(
    plateId: bigint,
    dto: CreateWellDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<WellWithChildren> {
    await this.verifyPlateOwnership(plateId, organizationId);
    const well = await this.prisma.well.create({
      data: {
        plateId,
        row: dto.row,
        column: dto.column,
        sampleType: dto.sampleType ?? null,
        sampleId: dto.sampleId ?? null,
        content: dto.content ?? null,
        concentration: dto.concentration ?? null,
        volume: dto.volume ?? null,
        viability: dto.viability ?? null,
        condition: dto.condition ?? null,
        notes: dto.notes ?? null,
        organizationId,
        createdById: userId,
      },
      include: wellInclude,
    });
    await this.recordActivity('well.create', userId, String(well.id), undefined, organizationId);
    return well;
  }

  async updateWell(
    plateId: bigint,
    wellId: bigint,
    dto: UpdateWellDto,
    organizationId: bigint,
  ): Promise<WellWithChildren> {
    await this.findWellById(plateId, wellId, organizationId);
    return this.prisma.well.update({
      where: { id: wellId },
      data: {
        row: dto.row,
        column: dto.column,
        sampleType: dto.sampleType,
        sampleId: dto.sampleId,
        content: dto.content,
        concentration: dto.concentration,
        volume: dto.volume,
        viability: dto.viability,
        condition: dto.condition,
        notes: dto.notes,
      },
      include: wellInclude,
    });
  }

  async deleteWell(plateId: bigint, wellId: bigint, organizationId: bigint): Promise<void> {
    await this.findWellById(plateId, wellId, organizationId);
    await this.prisma.well.delete({ where: { id: wellId } });
  }

  // ──────────────── Well contents (multi-element + colour merge) ────────────────

  /**
   * Apply a content to a SELECTION of positions in one shot. Wells absent at a
   * position are created first (so empty cells can be filled), then the content
   * is attached to each. Returns the affected wells with their full children so
   * the grid re-renders the blended colours immediately.
   */
  async applyContentToPositions(
    plateId: bigint,
    dto: ApplyContentDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<WellWithChildren[]> {
    await this.verifyPlateOwnership(plateId, organizationId);
    const affectedIds = await this.prisma.$transaction(async (tx) => {
      const ids: bigint[] = [];
      for (const pos of dto.positions) {
        const existing = await tx.well.findFirst({
          where: { plateId, row: pos.row, column: pos.column },
        });
        const well =
          existing ??
          (await tx.well.create({
            data: { plateId, row: pos.row, column: pos.column, organizationId, createdById: userId },
          }));
        await tx.wellContent.create({
          data: {
            wellId: well.id,
            kind: dto.content.kind,
            label: dto.content.label,
            color: dto.content.color ?? null,
            concentration: dto.content.concentration ?? null,
            volume: dto.content.volume ?? null,
            notes: dto.content.notes ?? null,
            organizationId,
            createdById: userId,
          },
        });
        ids.push(well.id);
      }
      return ids;
    });
    await this.recordActivity(
      'well.content.apply',
      userId,
      String(plateId),
      undefined,
      organizationId,
    );
    return this.prisma.well.findMany({
      where: { id: { in: affectedIds } },
      orderBy: [{ row: 'asc' }, { column: 'asc' }],
      include: wellInclude,
    });
  }

  async addWellContent(
    plateId: bigint,
    wellId: bigint,
    dto: CreateWellContentDto,
    actor: CurrentActorValue,
  ): Promise<WellWithChildren> {
    const { organizationId, userId } = actor;
    await this.findWellById(plateId, wellId, organizationId);
    await this.prisma.wellContent.create({
      data: {
        wellId,
        kind: dto.kind,
        label: dto.label,
        color: dto.color ?? null,
        concentration: dto.concentration ?? null,
        volume: dto.volume ?? null,
        notes: dto.notes ?? null,
        organizationId,
        createdById: userId,
      },
    });
    return this.findWellById(plateId, wellId, organizationId);
  }

  async deleteWellContent(
    plateId: bigint,
    wellId: bigint,
    contentId: bigint,
    organizationId: bigint,
  ): Promise<WellWithChildren> {
    await this.findWellById(plateId, wellId, organizationId);
    const content = await this.prisma.wellContent.findFirst({ where: { id: contentId, wellId } });
    if (!content) {
      throw new NotFoundException(`Content ${contentId} not found in well ${wellId}`);
    }
    await this.prisma.wellContent.delete({ where: { id: contentId } });
    return this.findWellById(plateId, wellId, organizationId);
  }

  // ──────────────── Well results ────────────────

  async addWellResult(
    plateId: bigint,
    wellId: bigint,
    dto: CreateWellResultDto,
    actor: CurrentActorValue,
  ): Promise<WellWithChildren> {
    const { organizationId, userId } = actor;
    await this.findWellById(plateId, wellId, organizationId);
    await this.prisma.wellResult.create({
      data: {
        wellId,
        name: dto.name,
        value: dto.value,
        unit: dto.unit ?? null,
        organizationId,
        createdById: userId,
      },
    });
    return this.findWellById(plateId, wellId, organizationId);
  }

  async deleteWellResult(
    plateId: bigint,
    wellId: bigint,
    resultId: bigint,
    organizationId: bigint,
  ): Promise<WellWithChildren> {
    await this.findWellById(plateId, wellId, organizationId);
    const result = await this.prisma.wellResult.findFirst({ where: { id: resultId, wellId } });
    if (!result) {
      throw new NotFoundException(`Result ${resultId} not found in well ${wellId}`);
    }
    await this.prisma.wellResult.delete({ where: { id: resultId } });
    return this.findWellById(plateId, wellId, organizationId);
  }

  // ──────────────── Plate templates ────────────────

  async listTemplates(organizationId: bigint): Promise<PlateTemplateModel[]> {
    return this.prisma.plateTemplate.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTemplate(
    dto: CreatePlateTemplateDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<PlateTemplateModel> {
    let layout: TemplateCell[];
    if (dto.fromPlateId !== undefined) {
      await this.verifyPlateOwnership(BigInt(dto.fromPlateId), organizationId);
      layout = await this.snapshotPlateLayout(BigInt(dto.fromPlateId));
    } else if (dto.layout) {
      layout = dto.layout;
    } else {
      throw new BadRequestException('Provide either `layout` or `fromPlateId`');
    }
    const created = await this.prisma.plateTemplate.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        format: dto.format,
        layout: layout,
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity('template.create', userId, String(created.id), undefined, organizationId);
    return created;
  }

  async deleteTemplate(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    const tpl = await this.prisma.plateTemplate.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (!tpl) {
      throw new NotFoundException(`Template ${id} not found`);
    }
    await this.prisma.plateTemplate.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.recordActivity('template.delete', userId, String(id), undefined, organizationId);
  }

  /** Apply a template's layout onto a plate, creating wells + contents. */
  async applyTemplate(
    plateId: bigint,
    templateId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<WellWithChildren[]> {
    await this.verifyPlateOwnership(plateId, organizationId);
    const tpl = await this.prisma.plateTemplate.findFirst({
      where: { id: templateId, organizationId, deletedAt: null },
    });
    if (!tpl) {
      throw new NotFoundException(`Template ${templateId} not found`);
    }
    const cells = tpl.layout as unknown as TemplateCell[];
    await this.prisma.$transaction(async (tx) => {
      for (const cell of cells) {
        const existing = await tx.well.findFirst({
          where: { plateId, row: cell.row, column: cell.column },
        });
        const well =
          existing ??
          (await tx.well.create({
            data: {
              plateId,
              row: cell.row,
              column: cell.column,
              organizationId,
              createdById: userId,
            },
          }));
        for (const c of cell.contents) {
          await tx.wellContent.create({
            data: {
              wellId: well.id,
              kind: c.kind,
              label: c.label,
              color: c.color ?? null,
              concentration: c.concentration ?? null,
              volume: c.volume ?? null,
              organizationId,
              createdById: userId,
            },
          });
        }
      }
    });
    await this.recordActivity('template.apply', userId, String(plateId), undefined, organizationId);
    return this.findAllWells(plateId, organizationId);
  }

  private async snapshotPlateLayout(plateId: bigint): Promise<TemplateCell[]> {
    const wells = await this.prisma.well.findMany({
      where: { plateId },
      orderBy: [{ row: 'asc' }, { column: 'asc' }],
      include: { contents: { orderBy: { createdAt: 'asc' } } },
    });
    return wells
      .filter((w) => w.contents.length > 0)
      .map((w) => ({
        row: w.row,
        column: w.column,
        contents: w.contents.map((c) => ({
          kind: c.kind,
          label: c.label,
          color: c.color ?? undefined,
          concentration: c.concentration ?? undefined,
          volume: c.volume ?? undefined,
        })),
      }));
  }

  // ──────────────── Plate exports (xlsx / pdf) ────────────────

  /** Excel workbook: one row per well with its contents + results flattened. */
  async exportPlateXlsx(plateId: bigint, organizationId: bigint): Promise<Buffer> {
    const plate = await this.verifyPlateOwnership(plateId, organizationId);
    const wells = await this.findAllWells(plateId, organizationId);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(plate.name.slice(0, 31) || 'Plate');
    sheet.columns = [
      { header: 'Well', key: 'well', width: 8 },
      { header: 'Row', key: 'row', width: 6 },
      { header: 'Column', key: 'column', width: 8 },
      { header: 'Contents', key: 'contents', width: 40 },
      { header: 'Sample type', key: 'sampleType', width: 16 },
      { header: 'Sample ID', key: 'sampleId', width: 16 },
      { header: 'Concentration', key: 'concentration', width: 14 },
      { header: 'Volume', key: 'volume', width: 10 },
      { header: 'Results', key: 'results', width: 40 },
    ];
    sheet.getRow(1).font = { bold: true };
    for (const w of wells) {
      sheet.addRow({
        well: `${w.row}${w.column}`,
        row: w.row,
        column: w.column,
        contents: w.contents.map((c) => c.label).join(', '),
        sampleType: w.sampleType ?? '',
        sampleId: w.sampleId ?? '',
        concentration: w.concentration ?? '',
        volume: w.volume ?? '',
        results: w.results.map((r) => formatResult(r.name, r.value, r.unit)).join(', '),
      });
    }
    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  /** PDF: a visual plate map (grid) with one coloured disc per well. */
  async exportPlatePdf(plateId: bigint, organizationId: bigint): Promise<Buffer> {
    const plate = await this.verifyPlateOwnership(plateId, organizationId);
    const wells = await this.findAllWells(plateId, organizationId);
    const layout = PLATE_LAYOUTS[plate.format] ?? PLATE_LAYOUTS['96']!;
    const byPos = new Map(wells.map((w) => [`${w.row}${w.column}`, w]));

    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    const done = new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });

    doc.fontSize(16).text(plate.name, { continued: false });
    doc.fontSize(9).fillColor('#666').text(`Format ${plate.format}`);
    doc.moveDown(0.5);

    const startX = 70;
    const startY = 90;
    const cell = pdfCellSize(plate.format);
    const r = cell / 2 - 2;

    doc.fillColor('#333').fontSize(7);
    layout.cols.forEach((c, i) => {
      doc.text(String(c), startX + i * cell, startY - 12, { width: cell, align: 'center' });
    });
    layout.rows.forEach((row, ri) => {
      doc.text(row, startX - 16, startY + ri * cell + cell / 2 - 4);
      layout.cols.forEach((col, ci) => {
        const cx = startX + ci * cell + cell / 2;
        const cy = startY + ri * cell + cell / 2;
        const well = byPos.get(`${row}${col}`);
        const color = well ? mergeColors(well.contents.map((c) => c.color)) : null;
        doc
          .circle(cx, cy, r)
          .lineWidth(0.5)
          .strokeColor('#bbb')
          .fillColor(color ?? '#ffffff')
          .fillAndStroke();
      });
    });

    doc.end();
    return done;
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const plates = await this.prisma.microPlate.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const header = 'id,name,format,description,createdAt';
    const rows = plates.map((p) =>
      [
        p.id.toString(),
        escapeCsvCell(p.name),
        escapeCsvCell(p.format),
        escapeCsvCell(p.description ?? ''),
        p.createdAt.toISOString(),
      ].join(','),
    );
    return [header, ...rows].join('\n');
  }
}
